import { z } from "zod";
import type { Game, StepScore, TimedMove } from "../game.ts";
import { findSaidDetails, listDetails } from "./details.ts";
import {
  COLORS,
  type DescribeAnswer,
  type DescribeMove,
  GROUND_THINGS,
  type Picture,
  type PictureStep,
  PLACES,
  SKY_THINGS,
  SPOTS,
} from "./kya-dekha.types.ts";

export const DESCRIBE_LIMIT_MS = 40_000;
/** After the talking ends, the recording still has to travel and be listened to. */
const CHECKING_TIME_MS = 20_000;
const POINTS_FOR_ALL_DETAILS = 800;
const POINTS_PER_LOOKALIKE = 150;
export const LOOKALIKE_COUNT = 3;

const pictureSchema = z.object({
  place: z.enum(PLACES),
  things: z
    .array(
      z.object({
        thing: z.enum([...SKY_THINGS, ...GROUND_THINGS]),
        spot: z.enum(SPOTS),
        count: z.number().int().min(1).max(4),
        color: z.enum(COLORS).nullable(),
      }),
    )
    .min(1),
});

export const kyaDekha: Game<PictureStep, Picture, DescribeMove, DescribeAnswer> = {
  id: "kya-dekha",
  stepSchema: z.object({ picture: pictureSchema, lookalikes: z.array(pictureSchema).length(LOOKALIKE_COUNT) }),
  moveSchema: z.object({
    saidDetailIds: z.array(z.string()).nullable(),
    isDailyLimitReached: z.boolean().default(false),
  }),
  stepLimitMs: DESCRIBE_LIMIT_MS + CHECKING_TIME_MS,
  answerShownMs: 25_000,

  getClip: () => null,
  viewStep: ({ picture }) => picture,
  canBeTyped: true,
  readSpeech: ({ picture }, { transcript, isDailyLimitReached }) => ({
    saidDetailIds: transcript === null ? null : findSaidDetails(picture, transcript),
    isDailyLimitReached,
  }),
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (step, movesByPlayer) => {
    const moves = movesByPlayer.map((playerMoves) => playerMoves[0]);
    // One player's failed connection to Saaras must not decide the match, so then nobody scores.
    const isEveryoneChecked = moves.every((move) => !move || move.move.saidDetailIds !== null);
    return moves.map((move) => scoreDescription(step, isEveryoneChecked ? move : undefined));
  },
  revealAnswer: ({ picture, lookalikes }) => ({
    details: listDetails(picture),
    lookalikes: lookalikes.map((lookalike) => ({ picture: lookalike, differsIn: findDifferences(picture, lookalike) })),
  }),
};

function scoreDescription(
  { picture, lookalikes }: PictureStep,
  description: TimedMove<DescribeMove> | undefined,
): StepScore {
  const said = description?.move.saidDetailIds ?? [];
  const ruledOutCount = lookalikes.filter((lookalike) => isRuledOut(findDifferences(picture, lookalike), said)).length;
  const detailPoints = Math.round((said.length / listDetails(picture).length) * POINTS_FOR_ALL_DETAILS);
  return {
    points: detailPoints + ruledOutCount * POINTS_PER_LOOKALIKE,
    outcome: ruledOutCount === lookalikes.length ? "perfect" : said.length > 0 ? "partial" : "missed",
    skillMarks: [],
  };
}

/** Saying one thing that isn't true of a lookalike is enough for a listener to cross it off. */
export const isRuledOut = (differences: string[], saidDetailIds: string[]) =>
  differences.some((id) => saidDetailIds.includes(id));

/** The details that are true of the picture but not of the lookalike. */
export function findDifferences(picture: Picture, lookalike: Picture): string[] {
  const shared = new Set(listDetails(lookalike).map(({ id }) => id));
  return listDetails(picture)
    .map(({ id }) => id)
    .filter((id) => !shared.has(id));
}
