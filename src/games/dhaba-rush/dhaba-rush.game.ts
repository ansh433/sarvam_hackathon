import { z } from "zod";
import type { Game, StepOutcome, StepScore, TimedMove } from "../game.ts";
import { LANGUAGE_CODES } from "../languages.ts";
import {
  type DhabaAnswer,
  type DhabaMove,
  type DhabaOrder,
  type DhabaOrderView,
  FOOD_IDS,
  MAX_OF_ONE_FOOD,
} from "./dhaba-rush.types.ts";

const ORDER_LIMIT_MS = 20_000;
const POINTS_PER_RIGHT_FOOD = 100;
const PENALTY_PER_UNORDERED_FOOD = 50;
const MAX_SPEED_BONUS = 200;

const plateSchema = z.partialRecord(z.enum(FOOD_IDS), z.number().int().min(0).max(MAX_OF_ONE_FOOD));

const orderSchema = z.object({
  clip: z.string().min(1),
  language: z.enum(LANGUAGE_CODES),
  customer: z.string().min(1),
  plate: plateSchema,
  spokenText: z.string().min(1),
  englishText: z.string().min(1),
  numberHints: z.array(z.string()),
});

export const dhabaRush: Game<DhabaOrder, DhabaOrderView, DhabaMove, DhabaAnswer> = {
  id: "dhaba-rush",
  stepSchema: orderSchema,
  moveSchema: z.object({ plate: plateSchema }),
  stepLimitMs: ORDER_LIMIT_MS,
  answerShownMs: 6_000,

  getClip: (order) => order.clip,
  viewStep: ({ language, customer, numberHints }) => ({ language, customer, numberHints }),
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (order, movesByPlayer) => movesByPlayer.map((moves) => scoreServing(order, moves[0])),
  revealAnswer: ({ plate, spokenText, englishText }) => ({ plate, spokenText, englishText }),
};

function scoreServing(order: DhabaOrder, serving: TimedMove<DhabaMove> | undefined): StepScore {
  const orderedFoods = FOOD_IDS.filter((food) => order.plate[food]);
  const isFoodRight = (food: (typeof FOOD_IDS)[number]) =>
    serving !== undefined && serving.move.plate[food] === order.plate[food];
  const skillMarks = orderedFoods.map((food) => ({ language: order.language, isCorrect: isFoodRight(food) }));

  if (!serving) return { points: 0, outcome: "missed", skillMarks };

  const rightCount = orderedFoods.filter(isFoodRight).length;
  const unorderedCount = FOOD_IDS.filter((food) => serving.move.plate[food] && !order.plate[food]).length;
  const isPerfect = rightCount === orderedFoods.length && unorderedCount === 0;

  // Speed only counts on a perfect plate, so guessing fast never beats listening.
  const speedBonus = isPerfect ? Math.round(MAX_SPEED_BONUS * (1 - serving.elapsedMs / ORDER_LIMIT_MS)) : 0;
  const points = Math.max(
    0,
    rightCount * POINTS_PER_RIGHT_FOOD - unorderedCount * PENALTY_PER_UNORDERED_FOOD + speedBonus,
  );
  const outcome: StepOutcome = isPerfect ? "perfect" : points > 0 ? "partial" : "missed";
  return { points, outcome, skillMarks };
}
