import type { GameId, StepScore, TimedMove } from "../../../games/game.ts";
import type { MatchMode, PublicPlayer } from "../../../protocol/messages.ts";

/** One player's side of a finished match. The moves are enough to replay it against someone else. */
export type Run = {
  runId: string;
  matchId: string;
  player: PublicPlayer;
  gameId: GameId;
  challengeId: string;
  totalPoints: number;
  isWin: boolean;
  movesByStep: TimedMove<unknown>[][];
  stepScores: StepScore[];
};

export type FinishedMatchRecord = {
  matchId: string;
  gameId: GameId;
  challengeId: string;
  mode: MatchMode;
  finishedAtMs: number;
  /** Only people who played this match now, never recordings. */
  runs: Run[];
};
