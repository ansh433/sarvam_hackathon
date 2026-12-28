import { execFileSync } from "node:child_process";
import { z } from "zod";
import { env } from "../../shared/env.ts";
import type { TimedMove } from "../game.ts";
import { pickRandom, randomBetween, saveChallenge, speakOnce } from "../save-challenge.ts";
import { CALL_SCRIPTS, type CallScript } from "./call-scripts.ts";
import type { PhoneCall, ScamMove, TrickMoment } from "./scam-ya-sach.types.ts";

/**
 * Makes new Scam Ya Sach? challenges: node src/games/scam-ya-sach/make-scam-ya-sach.ts 5
 * It spends Sarvam credits and needs ffmpeg.
 *
 * Bulbul speaks each line on its own, so the code knows to the millisecond when the trick is said.
 */
const PAUSE_BETWEEN_LINES_MS = 320;
const SCAMS_PER_CHALLENGE = 3;
const REAL_CALLS_PER_CHALLENGE = 2;

const challengeCount = z.coerce
  .number()
  .int()
  .min(1)
  .parse(process.argv[2] ?? 1);
const calls: PhoneCall[] = [];
for (const script of CALL_SCRIPTS) calls.push(await recordCall(script));

const scams = calls.filter((call) => call.trick);
const realCalls = calls.filter((call) => !call.trick);
for (let i = 0; i < challengeCount; i++) {
  const chosen = [...pickRandom(scams, SCAMS_PER_CHALLENGE), ...pickRandom(realCalls, REAL_CALLS_PER_CHALLENGE)];
  const shuffled = pickRandom(chosen, chosen.length);
  console.log(`Saved ${await saveChallenge("scam-ya-sach", shuffled, shuffled.map(makePracticeEnding))}`);
}

async function recordCall({ lines, speaker, trickLineIndex, ...caller }: CallScript): Promise<PhoneCall> {
  const lineFiles: string[] = [];
  for (const line of lines) lineFiles.push(`public${await speakLine(line, speaker)}`);

  const lineTimes: TrickMoment[] = [];
  let startsAtMs = 0;
  for (const file of lineFiles) {
    const endsAtMs = startsAtMs + measureMs(file);
    lineTimes.push({ startsAtMs, endsAtMs });
    startsAtMs = endsAtMs + PAUSE_BETWEEN_LINES_MS;
  }

  const clip = await speakOnce({ speaker, lines, PAUSE_BETWEEN_LINES_MS }, async () => joinLines(lineFiles));
  return {
    ...caller,
    clip,
    clipMs: measureMs(`public${clip}`),
    language: "hi-IN",
    trick: trickLineIndex === null ? null : lineTimes[trickLineIndex]!,
  };
}

function speakLine(text: string, speaker: string): Promise<string> {
  const request = {
    model: "bulbul:v4-flash",
    text,
    language_code: "hi-IN",
    speaker,
    pace: 1.05,
    output_audio_codec: "mp3",
  };
  return speakOnce(request, async () => {
    const response = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
      method: "POST",
      headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error(`Bulbul answered ${response.status}: ${await response.text()}`);
    return new Uint8Array(await response.arrayBuffer());
  });
}

function measureMs(file: string): number {
  const seconds = execFileSync("ffprobe", "-v error -show_entries format=duration -of csv=p=0".split(" ").concat(file));
  return Math.round(Number(seconds) * 1000);
}

function joinLines(files: string[]): Uint8Array {
  const pauses = files.map((_, i) => `[${i}]apad=pad_dur=${PAUSE_BETWEEN_LINES_MS}ms[line${i}]`).join(";");
  const joined = `${files.map((_, i) => `[line${i}]`).join("")}concat=n=${files.length}:v=0:a=1`;
  const inputs = files.flatMap((file) => ["-i", file]);
  return execFileSync("ffmpeg", ["-v", "error", ...inputs, "-filter_complex", `${pauses};${joined}`, "-f", "mp3", "-"]);
}

/** Notices most tricks late, and sometimes hangs up on a real caller. */
function makePracticeEnding({ trick, clipMs }: PhoneCall): TimedMove<ScamMove>[] {
  if (trick) return [{ move: { action: "hung_up" }, elapsedMs: trick.endsAtMs + randomBetween(400, 3_500) }];
  const isFooled = Math.random() < 0.3;
  return [
    isFooled
      ? { move: { action: "hung_up" }, elapsedMs: 5_000 }
      : { move: { action: "heard_to_end" }, elapsedMs: clipMs },
  ];
}
