import type { GameId, StepScore } from "../games/game.ts";
import type { LanguageCode } from "../games/languages.ts";
import type { PlayerFace } from "./faces.ts";

/** Everything the server sends to a phone. What phones send is parsed in matches.schemas.ts. */

export type PublicPlayer = { playerId: string; name: string; face: PlayerFace };

export type RivalKind =
  /** Playing right now. */
  | "live"
  /** A real player's saved run, replayed move by move. */
  | "recording"
  /** A built-in run, used until real recordings exist. */
  | "practice";

export type MatchMode = "live" | "daily" | "recorded";

export type SeatView = PublicPlayer & { kind: RivalKind };

export type MatchView = {
  matchId: string;
  gameId: GameId;
  mode: MatchMode;
  seats: SeatView[];
  stepCount: number;
  clips: string[];
};

export type PlayingStep = {
  stepIndex: number;
  /** The game's own StepView. Only that game's board knows its shape. */
  stepView: unknown;
  clip: string | null;
  startsAtMs: number;
  endsAtMs: number;
};

export type SeatStepResult = {
  playerId: string;
  score: StepScore;
  totalPoints: number;
  lastMove: unknown;
  lastMoveAtMs: number | null;
};

export type FinishedStep = {
  stepIndex: number;
  /** The game's own Answer. */
  answer: unknown;
  results: SeatStepResult[];
  nextStepAtMs: number;
};

export type LanguageTally = { language: LanguageCode; correctCount: number; attemptCount: number };

export type DailyPlace =
  | { status: "ranked"; place: number; playerCount: number }
  /** Only the first run of the day counts. */
  | { status: "already_played_today" };

export type FinishedMatch = {
  standings: { playerId: string; totalPoints: number; stepScores: StepScore[] }[];
  /** This player's own saved run, which is what a dare link points at. */
  runId: string;
  ratingChange: number | null;
  dailyPlace: DailyPlace | null;
  /** Set when the raced run's player lets friends hear it. Offered only now, because it gives the topic away. */
  rivalRecordingRunId: string | null;
};

export type ServerMessage =
  | { type: "signed_in"; player: PublicPlayer }
  | { type: "sign_in_failed" }
  | { type: "clock"; sentAtMs: number; serverNowMs: number }
  | { type: "queue_joined"; gameId: GameId; recordingAtMs: number }
  | { type: "room_opened"; roomCode: string; gameId: GameId }
  | { type: "waiting_for_host"; host: PublicPlayer }
  | { type: "room_unavailable" }
  | { type: "run_unavailable" }
  | { type: "match_found"; match: MatchView; serverNowMs: number }
  | { type: "step_started"; matchId: string; step: PlayingStep; serverNowMs: number }
  | { type: "player_moved"; matchId: string; playerId: string }
  | { type: "step_finished"; matchId: string; finished: FinishedStep; serverNowMs: number }
  | { type: "player_left"; matchId: string; playerId: string }
  | { type: "match_finished"; matchId: string; finished: FinishedMatch }
  | { type: "match_not_saved"; matchId: string };

export type SharedRun = {
  runId: string;
  gameId: GameId;
  player: PublicPlayer;
  totalPoints: number;
  stepScores: StepScore[];
};

export type RankingRow = { player: PublicPlayer; score: number; place: number };

export type PlayerProfile = {
  player: PublicPlayer;
  runCount: number;
  winCount: number;
  dayStreak: number;
  languages: LanguageTally[];
};
