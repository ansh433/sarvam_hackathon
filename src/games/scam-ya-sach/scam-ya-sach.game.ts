import { z } from "zod";
import { PLAYER_FACES } from "../../protocol/faces.ts";
import type { Game, StepOutcome, StepScore, TimedMove } from "../game.ts";
import { LANGUAGE_CODES } from "../languages.ts";
import type { PhoneCall, PhoneCallView, ScamAnswer, ScamMove, TrickMoment } from "./scam-ya-sach.types.ts";

const LONGEST_CALL_MS = 35_000;
const POINTS_FOR_RIGHT_CALL = 1000;
const MAX_SPEED_BONUS = 200;
/** Hanging up on everyone keeps you safe but teaches nothing, so it never beats listening. */
const POINTS_FOR_EARLY_GUESS = 400;
/** Time to notice the trick and reach the button. */
const REACTION_MS = 700;
/** After the trick, every second on the line costs more. */
const POINTS_LOST_PER_SECOND = 150;
const LEAST_POINTS_WHEN_CAUGHT = 200;
/** A phone's own clock may call the end slightly early. */
const END_TOLERANCE_MS = 1_500;

export const scamYaSach: Game<PhoneCall, PhoneCallView, ScamMove, ScamAnswer> = {
  id: "scam-ya-sach",
  stepSchema: z.object({
    clip: z.string().min(1),
    clipMs: z.number().int().min(1).max(LONGEST_CALL_MS),
    language: z.enum(LANGUAGE_CODES),
    callerName: z.string().min(1),
    callerFace: z.enum(PLAYER_FACES),
    trick: z.object({ startsAtMs: z.number().int().min(0), endsAtMs: z.number().int().min(0) }).nullable(),
    trickName: z.string().min(1),
    lesson: z.string().min(1),
  }),
  moveSchema: z.object({ action: z.enum(["hung_up", "heard_to_end"]) }),
  stepLimitMs: LONGEST_CALL_MS + 5_000,
  answerShownMs: 12_000,

  getClip: (call) => call.clip,
  viewStep: ({ callerName, callerFace, clipMs }) => ({ callerName, callerFace, clipMs }),
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (call, movesByPlayer) => movesByPlayer.map((moves) => scoreCall(call, moves[0])),
  revealAnswer: ({ trick, trickName, lesson, clipMs }) => ({ trick, trickName, lesson, clipMs }),
};

function scoreCall(call: PhoneCall, ending: TimedMove<ScamMove> | undefined): StepScore {
  const { points, outcome } = ending ? judgeEnding(call, ending) : { points: 0, outcome: "missed" as const };
  // It tests judgement, not an ear for the language, so it says nothing about languages.
  return { points, outcome, skillMarks: [] };
}

function judgeEnding(
  { trick, clipMs }: PhoneCall,
  { move, elapsedMs }: TimedMove<ScamMove>,
): { points: number; outcome: StepOutcome } {
  const didHearToEnd = move.action === "heard_to_end" && elapsedMs >= clipMs - END_TOLERANCE_MS;
  if (!trick)
    return didHearToEnd ? { points: POINTS_FOR_RIGHT_CALL, outcome: "perfect" } : { points: 0, outcome: "missed" };
  if (didHearToEnd) return { points: 0, outcome: "missed" };
  return judgeHangUp(trick, elapsedMs);
}

function judgeHangUp(trick: TrickMoment, elapsedMs: number): { points: number; outcome: StepOutcome } {
  if (elapsedMs < trick.startsAtMs) return { points: POINTS_FOR_EARLY_GUESS, outcome: "partial" };

  const caughtByMs = trick.endsAtMs + REACTION_MS;
  if (elapsedMs <= caughtByMs) {
    const share = (caughtByMs - elapsedMs) / (caughtByMs - trick.startsAtMs);
    return { points: POINTS_FOR_RIGHT_CALL + Math.round(MAX_SPEED_BONUS * share), outcome: "perfect" };
  }
  const lost = Math.round(((elapsedMs - caughtByMs) / 1000) * POINTS_LOST_PER_SECOND);
  return { points: Math.max(LEAST_POINTS_WHEN_CAUGHT, POINTS_FOR_RIGHT_CALL - lost), outcome: "partial" };
}
