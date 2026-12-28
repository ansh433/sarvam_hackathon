import { z } from "zod";
import type { Game, StepScore, TimedMove } from "../game.ts";
import { LANGUAGE_CODES } from "../languages.ts";
import type { GharAnswer, GharCall, GharCallView, GharMove } from "./ghar-kahan.types.ts";
import { findNearestState, STATE_CODES, tilesBetween } from "./state-map.ts";

const CALL_LIMIT_MS = 15_000;
const POINTS_FOR_HOME = 1000;
const POINTS_LOST_PER_TILE = 250;
const MAX_SPEED_BONUS = 200;
/** Off by about one state still shows a good ear. */
const PARTIAL_FROM_POINTS = 500;

export const gharKahan: Game<GharCall, GharCallView, GharMove, GharAnswer> = {
  id: "ghar-kahan",
  stepSchema: z.object({
    clip: z.string().min(1),
    language: z.enum(LANGUAGE_CODES),
    homeStates: z.array(z.enum(STATE_CODES)).min(1),
    englishText: z.string().min(1),
  }),
  moveSchema: z.object({ stateCode: z.enum(STATE_CODES) }),
  stepLimitMs: CALL_LIMIT_MS,
  answerShownMs: 6_000,

  getClip: (call) => call.clip,
  viewStep: () => null,
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (call, movesByPlayer) => movesByPlayer.map((moves) => scorePin(call, moves[0])),
  revealAnswer: ({ language, homeStates, englishText }) => ({ language, homeStates, englishText }),
};

function scorePin(call: GharCall, pin: TimedMove<GharMove> | undefined): StepScore {
  if (!pin) return { points: 0, outcome: "missed", skillMarks: [{ language: call.language, isCorrect: false }] };

  const { stateCode } = pin.move;
  const tilesAway = tilesBetween(findNearestState(call.homeStates, stateCode), stateCode);
  const isHome = tilesAway === 0;
  const speedBonus = isHome ? Math.round(MAX_SPEED_BONUS * (1 - pin.elapsedMs / CALL_LIMIT_MS)) : 0;
  const points = Math.max(0, Math.round(POINTS_FOR_HOME - POINTS_LOST_PER_TILE * tilesAway)) + speedBonus;
  return {
    points,
    outcome: isHome ? "perfect" : points >= PARTIAL_FROM_POINTS ? "partial" : "missed",
    skillMarks: [{ language: call.language, isCorrect: isHome }],
  };
}
