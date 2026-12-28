import { z } from "zod";
import type { Game, StepScore, TimedMove } from "../game.ts";
import { LANGUAGE_CODES } from "../languages.ts";
import type { FairAnswer, FairMove, FairSearch, FairSearchView } from "./mele-mein.types.ts";

const SEARCH_LIMIT_MS = 45_000;
const POINTS_FOR_FINDING = 500;
const MAX_SPEED_BONUS = 700;

const percentSchema = z.number().min(0).max(100);
const searchSchema = z
  .object({
    lostClip: z.string().min(1),
    lostPersonIndex: z.number().int().min(0),
    crowd: z
      .array(
        z.object({
          clip: z.string().min(1),
          language: z.enum(LANGUAGE_CODES),
          spot: z.object({ x: percentSchema, y: percentSchema }),
        }),
      )
      .min(2),
  })
  .refine(({ lostPersonIndex, crowd }) => lostPersonIndex < crowd.length, "The lost person must be in the crowd");

export const meleMein: Game<FairSearch, FairSearchView, FairMove, FairAnswer> = {
  id: "mele-mein",
  stepSchema: searchSchema,
  moveSchema: z.object({ personIndex: z.number().int().min(0) }),
  stepLimitMs: SEARCH_LIMIT_MS,
  answerShownMs: 8_000,

  getClip: (search) => search.lostClip,
  viewStep: ({ crowd }) => ({ crowd: crowd.map(({ clip, spot }) => ({ clip, spot })) }),
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (search, movesByPlayer) => movesByPlayer.map((moves) => scoreSearch(search, moves[0])),
  revealAnswer: ({ lostPersonIndex, crowd }) => ({
    lostPersonIndex,
    languages: crowd.map(({ language }) => language),
  }),
};

function scoreSearch({ crowd, lostPersonIndex }: FairSearch, pick: TimedMove<FairMove> | undefined): StepScore {
  const { language } = crowd[lostPersonIndex]!;
  const isFound = pick?.move.personIndex === lostPersonIndex;
  if (!isFound) return { points: 0, outcome: "missed", skillMarks: [{ language, isCorrect: false }] };
  const speedBonus = Math.round(MAX_SPEED_BONUS * (1 - pick.elapsedMs / SEARCH_LIMIT_MS));
  return { points: POINTS_FOR_FINDING + speedBonus, outcome: "perfect", skillMarks: [{ language, isCorrect: true }] };
}
