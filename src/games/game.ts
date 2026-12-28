import type { ZodType } from "zod";
import type { LanguageCode } from "./languages.ts";
import type { Speech } from "./speech.ts";

export const GAME_IDS = ["dhaba-rush", "ghar-kahan", "ruko-mat", "scam-ya-sach", "mele-mein", "kya-dekha"] as const;
export type GameId = (typeof GAME_IDS)[number];

/** A move and when it was made, on the server's clock, counted from the start of the step. */
export type TimedMove<Move> = { move: Move; elapsedMs: number };

export type StepOutcome = "perfect" | "partial" | "missed";

/** One thing the step tested, so insights can say which languages a player's ear knows. */
export type SkillMark = { language: LanguageCode; isCorrect: boolean };

export type StepScore = { points: number; outcome: StepOutcome; skillMarks: SkillMark[] };

/**
 * What every game must provide. A challenge is a list of steps prepared before the match.
 *
 * Every function here is pure: no clock, network, database or AI. That is what lets the
 * same engine run live duels, race a saved recording, and give the same score every time.
 */
export interface Game<Step, StepView, Move, Answer> {
  id: GameId;
  stepSchema: ZodType<Step>;
  moveSchema: ZodType<Move>;
  /** Longest a player may take, from the moment the step starts. */
  stepLimitMs: number;
  /** How long the answer stays up before the next step, unless everyone is ready sooner. */
  answerShownMs: number;
  /** The audio every phone plays the moment the step starts, or null when there is nothing to hear. */
  getClip(step: Step): string | null;
  /** What the phones may see while playing. It must never contain the answer. */
  viewStep(step: Step): StepView;
  /** Only in games played by talking. Turns what the player said into their move, which is then scored like any other. */
  readSpeech?(step: Step, speech: Speech): Move;
  /** In a game played by talking, whether typing the words is just as fair. */
  canBeTyped?: boolean;
  isDoneAfter(moves: TimedMove<Move>[]): boolean;
  /** One score per player, in the same order. Players come together so a game can reward being first. */
  scoreStep(step: Step, movesByPlayer: TimedMove<Move>[][]): StepScore[];
  revealAnswer(step: Step): Answer;
}
