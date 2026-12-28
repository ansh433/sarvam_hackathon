import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import type { PhoneMessage } from "../src/modules/matches/matches.schemas.ts";
import type { ServerMessage } from "../src/protocol/messages.ts";

const PORT = 3999;
const origin = `http://localhost:${PORT}`;
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/hojaye_test";
const { findChallenge } = await import("../src/modules/challenges/challenges.library.ts");
const { readRecording } = await import("../src/modules/matches/speech-reader.ts");
const { reserveSpeechSeconds } = await import("../src/modules/matches/speech-usage.repository.ts");
const { getIndiaDay } = await import("../src/shared/india-day.ts");
const { prepareDatabase, db } = await import("../src/shared/db.ts");

let server: ChildProcess;

/** Runs the real server, with the stand-in for Sarvam so that no test ever spends credits. */
beforeAll(async () => {
  await prepareDatabase();
  await db.query(
    "truncate players, matches, runs, daily_entries, ratings, language_tallies, recordings, speech_usage cascade",
  );
  server = spawn("node", ["--import", "./tests/fake-sarvam.ts", "server.ts"], {
    env: { ...process.env, NODE_ENV: "development", PORT: String(PORT) },
    stdio: ["ignore", "ignore", "inherit"],
  });
  await waitForServer();
}, 60_000);
afterAll(async () => {
  server.kill();
  await db.end();
});

async function waitForServer() {
  for (;;) {
    const response = await fetch(`${origin}/healthz`).catch(() => null);
    if (response?.ok) return;
    await new Promise((done) => setTimeout(done, 200));
  }
}

type MessageOf<T extends ServerMessage["type"]> = Extract<ServerMessage, { type: T }>;

/** A player as a phone sees the game: only messages in and out. */
async function openPhone(name: string, existingToken?: string) {
  const token = existingToken ?? (await createPlayer(name)).token;
  const socket = new WebSocket(`${origin.replace("http", "ws")}/ws`);
  const unread: ServerMessage[] = [];
  let wake = () => {};
  socket.on("message", (raw) => {
    unread.push(JSON.parse(raw.toString()));
    wake();
  });
  await new Promise((done) => socket.once("open", done));
  const send = (message: PhoneMessage) => socket.send(JSON.stringify(message));

  async function next<T extends ServerMessage["type"]>(type: T): Promise<MessageOf<T>> {
    for (;;) {
      const index = unread.findIndex((message) => message.type === type);
      if (index >= 0) return unread.splice(0, index + 1).at(-1) as MessageOf<T>;
      await new Promise<void>((done) => (wake = done));
    }
  }
  send({ type: "sign_in", token });
  const { player } = await next("signed_in");
  return { token, player, send, next, unread, close: () => socket.close() };
}

async function createPlayer(name: string): Promise<{ token: string }> {
  const response = await fetch(`${origin}/api/players`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, face: "meera" }),
  });
  expect(response.status).toBe(201);
  return response.json();
}

type Phone = Awaited<ReturnType<typeof openPhone>>;

const waitUntil = (timeMs: number) => new Promise((done) => setTimeout(done, Math.max(0, timeMs - Date.now())));

function submit(phone: Phone, matchId: string, stepIndex: number, move: unknown, moveId: string = randomUUID()) {
  phone.send({ type: "submit_move", matchId, stepIndex, moveId, move });
}

describe("a live duel through a friend's link", { timeout: 40_000 }, () => {
  it("plays every step, saves once, and can be raced afterwards", async () => {
    const [host, friend] = await Promise.all([openPhone("Ansh"), openPhone("Riya")]);
    host.send({ type: "open_room", gameId: "dhaba-rush" });
    const { roomCode } = await host.next("room_opened");
    friend.send({ type: "join_room", roomCode });
    const { match } = await host.next("match_found");
    expect((await friend.next("match_found")).match.matchId).toBe(match.matchId);
    expect(match.seats.map((seat) => seat.kind)).toEqual(["live", "live"]);

    for (let stepIndex = 0; stepIndex < match.stepCount; stepIndex++) {
      const { step } = await host.next("step_started");
      if (stepIndex === 0) submit(host, match.matchId, 0, { plate: { idli: 9 } }); // Before the start, so ignored.
      await waitUntil(step.startsAtMs + 20);
      const moveId = randomUUID();
      submit(host, match.matchId, stepIndex, { plate: { chai: 2, samosa: 3 } }, moveId);
      submit(host, match.matchId, stepIndex, { plate: { idli: 9 } }, moveId);
      submit(friend, match.matchId, stepIndex, { plate: { chai: "lots" } });
      submit(friend, match.matchId, stepIndex, { plate: { lassi: 1 } });
      const { finished } = await host.next("step_finished");
      expect(finished.stepIndex).toBe(stepIndex);
      if (stepIndex === 0) {
        const mine = finished.results.find((result) => result.playerId === host.player.playerId)!;
        expect(mine.score.outcome).toBe("perfect");
        expect(mine.lastMove).toEqual({ plate: { chai: 2, samosa: 3 } });
      }
      for (const phone of [host, friend]) phone.send({ type: "ready_for_next", matchId: match.matchId, stepIndex });
    }

    const [{ finished: mine }, { finished: theirs }] = await Promise.all([
      host.next("match_finished"),
      friend.next("match_finished"),
    ]);
    expect(mine.standings[0]!.playerId).toBe(host.player.playerId);
    expect(mine.ratingChange).toBe(16);
    expect(theirs.ratingChange).toBe(-16);

    const shared = await (await fetch(`${origin}/api/runs/${mine.runId}`)).json();
    expect(shared).toMatchObject({ player: { name: "Ansh" }, totalPoints: mine.standings[0]!.totalPoints });
    expect(JSON.stringify(shared)).not.toContain("movesByStep");
    const card = await fetch(`${origin}/r/${mine.runId}/card.png`);
    expect(card.headers.get("content-type")).toBe("image/png");

    const newcomer = await openPhone("Zoya");
    newcomer.send({ type: "accept_dare", runId: mine.runId });
    const { match: race } = await newcomer.next("match_found");
    expect(race.seats[1]).toMatchObject({ name: "Ansh", kind: "recording" });
    const { step } = await newcomer.next("step_started");
    await waitUntil(step.startsAtMs + 20);
    submit(newcomer, race.matchId, 0, { plate: { chai: 1 } });
    const { finished } = await newcomer.next("step_finished");
    expect(finished.results[1]!.score.outcome).toBe("perfect");
  });
});

describe("finding a rival", { timeout: 20_000 }, () => {
  it("pairs two people waiting for the same game, and only the same game", async () => {
    const [first, other, second] = await Promise.all([openPhone("A"), openPhone("B"), openPhone("C")]);
    first.send({ type: "join_queue", gameId: "ghar-kahan" });
    await first.next("queue_joined");
    other.send({ type: "join_queue", gameId: "dhaba-rush" });
    await other.next("queue_joined");
    second.send({ type: "join_queue", gameId: "ghar-kahan" });
    const { match } = await first.next("match_found");
    expect(match.seats.map((seat) => seat.name).sort()).toEqual(["A", "C"]);

    second.send({ type: "leave_match", matchId: match.matchId });
    expect((await first.next("player_left")).playerId).toBe(second.player.playerId);
    first.send({ type: "leave_match", matchId: match.matchId });
  });

  it("gives a practice rival when nobody is waiting and nobody has a saved run", async () => {
    const phone = await openPhone("Solo");
    phone.send({ type: "join_queue", gameId: "ghar-kahan" });
    await phone.next("queue_joined");
    phone.send({ type: "play_recording", gameId: "ghar-kahan" });
    const { match } = await phone.next("match_found");
    expect(match.seats[1]!.kind).toBe("practice");
    expect(match.clips.join()).not.toMatch(/IN|mr|ta/);
    phone.send({ type: "leave_match", matchId: match.matchId });
  });

  it("holds the friend until a host who switched apps comes back", async () => {
    const host = await openPhone("Host");
    host.send({ type: "open_room", gameId: "ghar-kahan" });
    const { roomCode } = await host.next("room_opened");
    host.close();
    await waitUntil(Date.now() + 100);
    const friend = await openPhone("Friend");
    friend.send({ type: "join_room", roomCode });
    expect((await friend.next("waiting_for_host")).host.name).toBe("Host");

    const hostAgain = await openPhone("Host", host.token);
    const { match } = await hostAgain.next("match_found");
    expect((await friend.next("match_found")).match.matchId).toBe(match.matchId);

    // Dropping out mid-match puts the player back in the same match.
    friend.close();
    const friendAgain = await openPhone("Friend", friend.token);
    expect((await friendAgain.next("match_found")).match.matchId).toBe(match.matchId);
    expect((await friendAgain.next("step_started")).step.stepIndex).toBe(0);
    hostAgain.send({ type: "leave_match", matchId: match.matchId });
    friendAgain.send({ type: "leave_match", matchId: match.matchId });
  });
});

describe("today's round", { timeout: 60_000 }, () => {
  it("counts only the first try", async () => {
    const phone = await openPhone("Daily");
    const placings = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      phone.send({ type: "play_daily", gameId: "ghar-kahan" });
      const { match } = await phone.next("match_found");
      for (let stepIndex = 0; stepIndex < match.stepCount; stepIndex++) {
        const { step } = await phone.next("step_started");
        await waitUntil(step.startsAtMs + 20);
        submit(phone, match.matchId, stepIndex, { stateCode: "KA" });
        await phone.next("step_finished");
        phone.send({ type: "ready_for_next", matchId: match.matchId, stepIndex });
      }
      placings.push((await phone.next("match_finished")).finished.dailyPlace);
    }
    expect(placings).toEqual([{ status: "ranked", place: 1, playerCount: 1 }, { status: "already_played_today" }]);
    const rankings = await (await fetch(`${origin}/api/games/ghar-kahan/rankings`)).json();
    expect(rankings.today).toHaveLength(1);
    const profile = await (
      await fetch(`${origin}/api/players/me`, { headers: { authorization: `Bearer ${phone.token}` } })
    ).json();
    expect(profile).toMatchObject({ runCount: 2, dayStreak: 1 });
    expect(findChallenge("ghar-kahan", "nope")).toBeNull();
  });
});

describe("a game played by talking", { timeout: 30_000 }, () => {
  const SAMPLE_RATE = 16_000;
  /** A tone that dips like syllables, then silence long enough to be out. */
  const recordTalk = (seconds: number) =>
    Int16Array.from({ length: (seconds + 2) * SAMPLE_RATE }, (_, i) => {
      const isVoice = i < seconds * SAMPLE_RATE && (i / SAMPLE_RATE) % 0.4 < 0.35;
      return isVoice ? Math.sin(i / 10) * 8_000 : 0;
    });
  const upload = (phone: Phone, matchId: string, stepIndex: number, samples: Int16Array<ArrayBuffer>) =>
    fetch(`${origin}/api/matches/${matchId}/steps/${stepIndex}/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${phone.token}`, "content-type": "application/octet-stream" },
      body: samples,
    });

  it("scores the recording on the server, and lets a friend hear it only once it's shared", async () => {
    const phone = await openPhone("Talker");
    phone.send({ type: "play_daily", gameId: "ruko-mat" });
    const { match } = await phone.next("match_found");
    expect(match.clips).toEqual([]);

    for (let stepIndex = 0; stepIndex < match.stepCount; stepIndex++) {
      const { step } = await phone.next("step_started");
      await waitUntil(step.startsAtMs + 4_100);
      submit(phone, match.matchId, stepIndex, {
        spokeMs: 60_000,
        longestPauseMs: 0,
        didFinish: true,
        wordsUsed: [],
        wordsPerMinute: 1,
      });
      const statuses = await Promise.all(
        [0, 1].map(async () => (await upload(phone, match.matchId, stepIndex, recordTalk(2))).status),
      );
      expect(statuses).toEqual([204, 204]);
      const { finished } = await phone.next("step_finished");
      const mine = finished.results.find((result) => result.playerId === phone.player.playerId)!;
      expect(mine.lastMove).toMatchObject({ didFinish: false });
      expect((mine.lastMove as { spokeMs: number }).spokeMs).toBeLessThan(2_100);
      expect((mine.lastMove as { wordsUsed: string[] }).wordsUsed).not.toBeNull();
      phone.send({ type: "ready_for_next", matchId: match.matchId, stepIndex });
    }

    const { finished } = await phone.next("match_finished");
    const recordingUrl = `${origin}/api/runs/${finished.runId}/recording`;
    const stranger = await openPhone("Stranger");
    const share = (sharer: Phone) =>
      fetch(recordingUrl, {
        method: "PUT",
        headers: { authorization: `Bearer ${sharer.token}`, "content-type": "audio/webm;codecs=opus" },
        body: new Uint8Array([1, 2, 3]),
      });
    expect((await fetch(recordingUrl)).status).toBe(404);
    expect((await share(stranger)).status).toBe(404);
    expect((await share(phone)).status).toBe(204);
    const heard = await fetch(recordingUrl);
    expect(heard.headers.get("content-type")).toBe("audio/webm");
    expect(new Uint8Array(await heard.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    await fetch(recordingUrl, { method: "DELETE", headers: { authorization: `Bearer ${phone.token}` } });
    expect((await fetch(recordingUrl)).status).toBe(404);
  });
});

describe("the daily limit on speech sent to Saaras", () => {
  const AN_HOUR = 3_600;

  it("never goes over, even when players finish together", async () => {
    const reserved = await Promise.all(Array.from({ length: 5 }, () => reserveSpeechSeconds("2000-01-01", 1_000)));
    expect(reserved.filter(Boolean)).toHaveLength(3);
    expect(await reserveSpeechSeconds("2000-01-01", 600)).toBe(true);
    expect(await reserveSpeechSeconds("2000-01-01", 1)).toBe(false);
    expect(await reserveSpeechSeconds("2000-01-02", AN_HOUR + 1)).toBe(false);
  });

  it("stops calling Saaras once the day is used up", async () => {
    await db.query(
      "insert into speech_usage values ($1, $2) on conflict (day) do update set seconds = excluded.seconds",
      [getIndiaDay(Date.now()), AN_HOUR],
    );
    const saaras = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Saaras must not be called"));
    const speech = await readRecording(new Int16Array(16_000).fill(500));
    expect(speech).toMatchObject({ transcript: null, isDailyLimitReached: true });
    expect(saaras).not.toHaveBeenCalled();
    saaras.mockRestore();
  });
});

describe("a description typed instead of spoken", { timeout: 20_000 }, () => {
  it("is scored by the server, but only in games where typing is fair", async () => {
    const phone = await openPhone("Typist");
    const type = async (gameId: "kya-dekha" | "ruko-mat") => {
      phone.send({ type: "play_daily", gameId });
      const { match } = await phone.next("match_found");
      const { step } = await phone.next("step_started");
      await waitUntil(step.startsAtMs + 50);
      const { status } = await fetch(`${origin}/api/matches/${match.matchId}/steps/0/speech`, {
        method: "POST",
        headers: { authorization: `Bearer ${phone.token}`, "content-type": "text/plain" },
        body: "beach market village hills",
      });
      return { status, matchId: match.matchId };
    };
    expect((await type("kya-dekha")).status).toBe(204);
    const { finished } = await phone.next("step_finished");
    const mine = finished.results.find((result) => result.playerId === phone.player.playerId)!;
    expect(mine.score.points).toBeGreaterThan(0);
    const rejected = await type("ruko-mat");
    expect(rejected.status).toBe(400);
    phone.send({ type: "leave_match", matchId: rejected.matchId });
  });
});
