import type { StepScore, TimedMove } from "../../games/game.ts";
import type { AnyGame } from "../../games/registry.ts";
import type { FinishedStep, MatchMode, SeatView } from "../../protocol/messages.ts";
import { keepOnServer } from "../../shared/keep-on-server.ts";
import type { Challenge } from "../challenges/challenges.library.ts";

export type Seat = SeatView & {
  /** What a recording or practice rival will do. Empty for someone playing live. */
  plannedMoves: TimedMove<unknown>[][];
  /** The saved run being raced, if there is one. */
  recordedRunId: string | null;
  /** Their recording for this step has arrived, so a second copy is ignored. */
  hasSentSpeech: boolean;
  movesByStep: TimedMove<unknown>[][];
  stepScores: StepScore[];
  isReadyForNext: boolean;
  hasLeft: boolean;
};

export type LiveMatch = {
  matchId: string;
  game: AnyGame;
  challenge: Challenge;
  mode: MatchMode;
  seats: Seat[];
  phase: "playing" | "showing_answer" | "finished";
  stepIndex: number;
  stepStartsAtMs: number;
  lastFinishedStep: FinishedStep | null;
  acceptedMoveIds: Set<string>;
  timers: Set<NodeJS.Timeout>;
};

/** The only file that holds matches being played. A match's timers live here too, so it stays on one server. */
const matchesById = keepOnServer("live-matches", () => new Map<string, LiveMatch>());

export function addLiveMatch(match: LiveMatch): void {
  matchesById.set(match.matchId, match);
}

export function findLiveMatch(matchId: string): LiveMatch | null {
  return matchesById.get(matchId) ?? null;
}

export function findLiveMatchOf(playerId: string): LiveMatch | null {
  for (const match of matchesById.values()) {
    const isPlaying = match.seats.some((seat) => seat.kind === "live" && seat.playerId === playerId && !seat.hasLeft);
    if (isPlaying) return match;
  }
  return null;
}

export function removeLiveMatch(match: LiveMatch): void {
  for (const timer of match.timers) clearTimeout(timer);
  match.timers.clear();
  matchesById.delete(match.matchId);
}
