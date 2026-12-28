import { randomUUID } from "node:crypto";
import type { TimedMove } from "../../games/game.ts";
import { GAMES } from "../../games/registry.ts";
import { SPEECH_SAMPLE_RATE, type Speech } from "../../games/speech.ts";
import type { MatchMode, MatchView, PlayingStep, PublicPlayer, ServerMessage } from "../../protocol/messages.ts";
import type { Challenge } from "../challenges/challenges.library.ts";
import { hasRecording } from "../recordings/recordings.repository.ts";
import { saveFinishedMatch } from "../runs/runs.service.ts";
import type { Run } from "../runs/runs.types.ts";
import {
  addLiveMatch,
  findLiveMatch,
  findLiveMatchOf,
  type LiveMatch,
  removeLiveMatch,
  type Seat,
} from "./live-matches.ts";
import { sendToPlayer } from "./player-connections.ts";
import { readRecording } from "./speech-reader.ts";

/** Time for the two faces to meet on screen, and for slow phones to load the voices. */
const VERSUS_SCREEN_MS = 4_200;
/** Between "next" and the sound starting, so both phones have the step before it plays. */
const STEP_LEAD_MS = 900;
/** A move made at the last instant still has to travel. */
const LATE_MOVE_GRACE_MS = 400;

export type Rival = { kind: "live"; player: PublicPlayer } | { kind: "recording"; run: Run } | { kind: "practice" };

type StartMatchInput = { mode: MatchMode; challenge: Challenge; player: PublicPlayer; rival: Rival };

export type SubmitMoveOutcome = "accepted" | "already_submitted" | "too_late" | "invalid_move";

export function startMatch({ mode, challenge, player, rival }: StartMatchInput): LiveMatch {
  const match: LiveMatch = {
    matchId: randomUUID(),
    game: GAMES[challenge.gameId],
    challenge,
    mode,
    seats: [createLiveSeat(player), createRivalSeat(rival, challenge)],
    phase: "playing",
    stepIndex: 0,
    stepStartsAtMs: 0,
    lastFinishedStep: null,
    acceptedMoveIds: new Set(),
    timers: new Set(),
  };
  addLiveMatch(match);
  sendToEveryone(match, { type: "match_found", match: toMatchView(match), serverNowMs: Date.now() });
  startStep(match, 0, VERSUS_SCREEN_MS);
  return match;
}

function createLiveSeat(player: PublicPlayer): Seat {
  return {
    ...player,
    kind: "live",
    plannedMoves: [],
    recordedRunId: null,
    hasSentSpeech: false,
    movesByStep: [],
    stepScores: [],
    isReadyForNext: false,
    hasLeft: false,
  };
}

function createRivalSeat(rival: Rival, challenge: Challenge): Seat {
  switch (rival.kind) {
    case "live":
      return createLiveSeat(rival.player);
    case "recording":
      return {
        ...createLiveSeat(rival.run.player),
        kind: "recording",
        plannedMoves: rival.run.movesByStep,
        recordedRunId: rival.run.runId,
      };
    case "practice":
      return {
        ...createLiveSeat({ playerId: randomUUID(), name: "Meera", face: "meera" }),
        kind: "practice",
        plannedMoves: challenge.practiceMoves,
      };
    default: {
      const unhandled: never = rival;
      throw new Error(`Unhandled rival: ${JSON.stringify(unhandled)}`);
    }
  }
}

function startStep(match: LiveMatch, stepIndex: number, leadMs: number): void {
  match.phase = "playing";
  match.stepIndex = stepIndex;
  match.stepStartsAtMs = Date.now() + leadMs;
  for (const seat of match.seats) {
    seat.isReadyForNext = false;
    seat.hasSentSpeech = false;
    seat.movesByStep[stepIndex] = [];
  }
  sendToEveryone(match, {
    type: "step_started",
    matchId: match.matchId,
    step: getPlayingStep(match),
    serverNowMs: Date.now(),
  });

  for (const seat of match.seats) {
    for (const planned of seat.plannedMoves[stepIndex] ?? []) {
      schedule(match, leadMs + planned.elapsedMs, () => recordMove(match, seat, planned));
    }
  }
  schedule(match, leadMs + match.game.stepLimitMs + LATE_MOVE_GRACE_MS, () => finishStep(match));
}

export function submitMove(
  playerId: string,
  input: { matchId: string; stepIndex: number; moveId: string; move: unknown },
): SubmitMoveOutcome {
  const match = findLiveMatch(input.matchId);
  const seat = match && findLiveSeat(match, playerId);
  if (!match || !seat) return "too_late";
  if (match.acceptedMoveIds.has(input.moveId)) return "already_submitted";

  // In a speaking game the server works the move out itself, so a phone can't simply claim one.
  if (match.game.readSpeech) return "invalid_move";
  const elapsedMs = Date.now() - match.stepStartsAtMs;
  if (!canStillMove(match, seat, input.stepIndex)) return "too_late";

  const move = match.game.moveSchema.safeParse(input.move);
  if (!move.success) return "invalid_move";

  match.acceptedMoveIds.add(input.moveId);
  recordMove(match, seat, { move: move.data, elapsedMs: Math.min(elapsedMs, match.game.stepLimitMs) });
  return "accepted";
}

type SpeechInput = { matchId: string; stepIndex: number };

/** The recording becomes a move here and is then thrown away. Only the numbers are saved. */
export function submitSpeech(
  playerId: string,
  input: SpeechInput & { samples: Int16Array },
): Promise<SubmitMoveOutcome> {
  return turnSpeechIntoMove(playerId, input, (elapsedMs) =>
    // Nobody can have talked for longer than the step has been running.
    readRecording(input.samples.subarray(0, Math.floor((elapsedMs / 1000) * SPEECH_SAMPLE_RATE))),
  );
}

export async function submitTypedSpeech(
  playerId: string,
  input: SpeechInput & { text: string },
): Promise<SubmitMoveOutcome> {
  if (!findLiveMatch(input.matchId)?.game.canBeTyped) return "invalid_move";
  return turnSpeechIntoMove(playerId, input, async () => ({
    levels: [],
    transcript: input.text,
    isDailyLimitReached: false,
  }));
}

async function turnSpeechIntoMove(
  playerId: string,
  input: SpeechInput,
  readSpeech: (elapsedMs: number) => Promise<Speech>,
): Promise<SubmitMoveOutcome> {
  const match = findLiveMatch(input.matchId);
  const seat = match && findLiveSeat(match, playerId);
  if (!match || !seat) return "too_late";
  if (!match.game.readSpeech) return "invalid_move";
  // Checked first: a resend often arrives after the first copy has already ended the step.
  if (seat.hasSentSpeech && match.stepIndex === input.stepIndex) return "already_submitted";
  if (!canStillMove(match, seat, input.stepIndex)) return "too_late";
  seat.hasSentSpeech = true;

  const elapsedMs = Date.now() - match.stepStartsAtMs;
  const speech = await readSpeech(elapsedMs);
  if (seat.hasLeft || !canStillMove(match, seat, input.stepIndex)) return "too_late";

  const move = match.game.readSpeech(match.challenge.steps[input.stepIndex], speech);
  recordMove(match, seat, { move, elapsedMs: Math.min(elapsedMs, match.game.stepLimitMs) });
  return "accepted";
}

function canStillMove(match: LiveMatch, seat: Seat, stepIndex: number): boolean {
  const isOpen = match.phase === "playing" && match.stepIndex === stepIndex && Date.now() >= match.stepStartsAtMs;
  return isOpen && !match.game.isDoneAfter(seat.movesByStep[stepIndex]!);
}

function recordMove(match: LiveMatch, seat: Seat, move: TimedMove<unknown>): void {
  seat.movesByStep[match.stepIndex]!.push(move);
  sendToEveryone(match, { type: "player_moved", matchId: match.matchId, playerId: seat.playerId });

  const isEveryLiveSeatDone = match.seats.every(
    (other) => other.kind !== "live" || other.hasLeft || match.game.isDoneAfter(other.movesByStep[match.stepIndex]!),
  );
  if (isEveryLiveSeatDone) finishStep(match);
}

function finishStep(match: LiveMatch): void {
  clearTimers(match);
  const { game, stepIndex } = match;
  const step = match.challenge.steps[stepIndex];

  for (const seat of match.seats) {
    // Nobody should wait for a recording to catch up, so its remaining moves are counted straight away.
    if (seat.kind !== "live") seat.movesByStep[stepIndex] = seat.plannedMoves[stepIndex] ?? [];
  }
  const scores = game.scoreStep(
    step,
    match.seats.map((seat) => seat.movesByStep[stepIndex]!),
  );
  match.seats.forEach((seat, index) => (seat.stepScores[stepIndex] = scores[index]!));

  match.phase = "showing_answer";
  match.lastFinishedStep = {
    stepIndex,
    answer: game.revealAnswer(step),
    results: match.seats.map((seat, index) => ({
      playerId: seat.playerId,
      score: scores[index]!,
      totalPoints: getTotalPoints(seat),
      lastMove: seat.movesByStep[stepIndex]!.at(-1)?.move ?? null,
      lastMoveAtMs: seat.movesByStep[stepIndex]!.at(-1)?.elapsedMs ?? null,
    })),
    nextStepAtMs: Date.now() + game.answerShownMs,
  };
  sendToEveryone(match, {
    type: "step_finished",
    matchId: match.matchId,
    finished: match.lastFinishedStep,
    serverNowMs: Date.now(),
  });
  schedule(match, game.answerShownMs, () => continueMatch(match));
}

export function markReadyForNext(playerId: string, input: { matchId: string; stepIndex: number }): void {
  const match = findLiveMatch(input.matchId);
  const seat = match && findLiveSeat(match, playerId);
  if (!match || !seat || match.phase !== "showing_answer" || match.stepIndex !== input.stepIndex) return;
  seat.isReadyForNext = true;
  continueIfEveryoneIsReady(match);
}

function continueIfEveryoneIsReady(match: LiveMatch): void {
  const isEveryoneReady = match.seats.every((seat) => seat.kind !== "live" || seat.hasLeft || seat.isReadyForNext);
  if (isEveryoneReady) continueMatch(match);
}

function continueMatch(match: LiveMatch): void {
  clearTimers(match);
  const nextStepIndex = match.stepIndex + 1;
  if (nextStepIndex < match.challenge.steps.length) startStep(match, nextStepIndex, STEP_LEAD_MS);
  else void saveAndAnnounceResult(match);
}

async function saveAndAnnounceResult(match: LiveMatch): Promise<void> {
  match.phase = "finished";
  removeLiveMatch(match);
  const bestPoints = Math.max(...match.seats.map(getTotalPoints));
  const isTie = match.seats.every((seat) => getTotalPoints(seat) === bestPoints);
  const runs = match.seats
    .filter((seat) => seat.kind === "live" && !seat.hasLeft)
    .map((seat): Run => {
      const { playerId, name, face } = seat;
      return {
        runId: randomUUID(),
        matchId: match.matchId,
        player: { playerId, name, face },
        gameId: match.challenge.gameId,
        challengeId: match.challenge.challengeId,
        totalPoints: getTotalPoints(seat),
        isWin: !isTie && getTotalPoints(seat) === bestPoints,
        movesByStep: seat.movesByStep,
        stepScores: seat.stepScores,
      };
    });

  try {
    const { ratingChanges, dailyPlaces } = await saveFinishedMatch({
      matchId: match.matchId,
      gameId: match.challenge.gameId,
      challengeId: match.challenge.challengeId,
      mode: match.mode,
      finishedAtMs: Date.now(),
      runs,
    });
    const standings = match.seats
      .map((seat) => ({
        playerId: seat.playerId,
        totalPoints: getTotalPoints(seat),
        stepScores: seat.stepScores,
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints);
    const racedRunId = match.seats.find((seat) => seat.recordedRunId)?.recordedRunId ?? null;
    const rivalRecordingRunId = racedRunId && (await hasRecording(racedRunId)) ? racedRunId : null;
    for (const run of runs) {
      const { playerId } = run.player;
      sendToPlayer(playerId, {
        type: "match_finished",
        matchId: match.matchId,
        finished: {
          standings,
          runId: run.runId,
          ratingChange: ratingChanges.get(playerId) ?? null,
          dailyPlace: dailyPlaces.get(playerId) ?? null,
          rivalRecordingRunId,
        },
      });
    }
  } catch (error) {
    // Nothing awaits this function, so without this one failed save would stop the whole server.
    console.error(`Could not save match ${match.matchId}`, error);
    for (const run of runs) sendToPlayer(run.player.playerId, { type: "match_not_saved", matchId: match.matchId });
  }
}

/** The other player keeps going and stops waiting for whoever left. */
export function leaveMatch(playerId: string, matchId: string): void {
  const match = findLiveMatch(matchId);
  const seat = match && findLiveSeat(match, playerId);
  if (!match || !seat) return;
  seat.hasLeft = true;

  const isAnyoneStillPlaying = match.seats.some((other) => other.kind === "live" && !other.hasLeft);
  if (!isAnyoneStillPlaying) {
    removeLiveMatch(match);
    return;
  }
  sendToEveryone(match, { type: "player_left", matchId, playerId });
  if (match.phase === "showing_answer") continueIfEveryoneIsReady(match);
  else if (match.seats.every((other) => other.hasLeft || match.game.isDoneAfter(other.movesByStep[match.stepIndex]!))) {
    finishStep(match);
  }
}

/** After a dropped connection, puts the player back where the match is now. */
export function sendOngoingMatch(playerId: string): void {
  const match = findLiveMatchOf(playerId);
  if (!match) return;
  const serverNowMs = Date.now();
  sendToPlayer(playerId, { type: "match_found", match: toMatchView(match), serverNowMs });
  if (match.lastFinishedStep) {
    sendToPlayer(playerId, {
      type: "step_finished",
      matchId: match.matchId,
      finished: match.lastFinishedStep,
      serverNowMs,
    });
  }
  if (match.phase === "playing") {
    sendToPlayer(playerId, { type: "step_started", matchId: match.matchId, step: getPlayingStep(match), serverNowMs });
  }
}

function getPlayingStep(match: LiveMatch): PlayingStep {
  const step = match.challenge.steps[match.stepIndex];
  return {
    stepIndex: match.stepIndex,
    stepView: match.game.viewStep(step),
    clip: match.game.getClip(step),
    startsAtMs: match.stepStartsAtMs,
    endsAtMs: match.stepStartsAtMs + match.game.stepLimitMs,
  };
}

function toMatchView(match: LiveMatch): MatchView {
  return {
    matchId: match.matchId,
    gameId: match.challenge.gameId,
    mode: match.mode,
    seats: match.seats.map(({ playerId, name, face, kind }) => ({ playerId, name, face, kind })),
    stepCount: match.challenge.steps.length,
    clips: [...new Set(match.challenge.steps.map((step) => match.game.getClip(step)))].filter((clip) => clip !== null),
  };
}

const findLiveSeat = (match: LiveMatch, playerId: string) =>
  match.seats.find((seat) => seat.kind === "live" && seat.playerId === playerId && !seat.hasLeft) ?? null;

const getTotalPoints = (seat: Seat) => seat.stepScores.reduce((total, score) => total + score.points, 0);

function sendToEveryone(match: LiveMatch, message: ServerMessage): void {
  for (const seat of match.seats) if (seat.kind === "live" && !seat.hasLeft) sendToPlayer(seat.playerId, message);
}

function schedule(match: LiveMatch, delayMs: number, work: () => void): void {
  const timer = setTimeout(() => {
    match.timers.delete(timer);
    work();
  }, delayMs);
  match.timers.add(timer);
}

function clearTimers(match: LiveMatch): void {
  for (const timer of match.timers) clearTimeout(timer);
  match.timers.clear();
}
