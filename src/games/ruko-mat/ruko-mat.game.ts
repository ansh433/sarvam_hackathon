import { z } from "zod";
import type { Game, StepOutcome, StepScore, TimedMove } from "../game.ts";
import type { Speech } from "../speech.ts";
import { splitWords } from "../spoken-words.ts";
import type { RukoAnswer, RukoMove, RukoTopic, RukoTopicView } from "./ruko-mat.types.ts";
import { areWordsChecked, wasSaid } from "./surprise-words.ts";
import { followTalk, TALK_LIMIT_MS } from "./talk.ts";

/** After the minute ends, the recording still has to travel and be listened to. */
const CHECKING_TIME_MS = 20_000;
const POINTS_PER_SECOND = 10;
const POINTS_PER_WORD = 100;
const PARTIAL_FROM_MS = 20_000;
/** Too short a run to say anything about speed. */
const PACE_NEEDS_MS = 5_000;

export const rukoMat: Game<RukoTopic, RukoTopicView, RukoMove, RukoAnswer> = {
  id: "ruko-mat",
  stepSchema: z.object({
    topic: z.string().min(1),
    topicHindi: z.string().min(1),
    surpriseWords: z.array(z.object({ word: z.string().min(1), alsoWritten: z.array(z.string().min(1)) })).length(3),
  }),
  moveSchema: z.object({
    spokeMs: z.number().int().min(0).max(TALK_LIMIT_MS),
    longestPauseMs: z.number().int().min(0),
    didFinish: z.boolean(),
    wordsUsed: z.array(z.string()).nullable(),
    isDailyLimitReached: z.boolean().default(false),
    wordsPerMinute: z.number().int().min(0).nullable(),
  }),
  stepLimitMs: TALK_LIMIT_MS + CHECKING_TIME_MS,
  answerShownMs: 15_000,

  getClip: () => null,
  viewStep: ({ topic, topicHindi, surpriseWords }) => ({
    topic,
    topicHindi,
    words: surpriseWords.map(({ word }) => word),
  }),
  readSpeech,
  isDoneAfter: (moves) => moves.length > 0,
  scoreStep: (_topic, movesByPlayer) => {
    const runs = movesByPlayer.map((moves) => moves[0]);
    const doWordsCount = areWordsChecked(runs.map((run) => run?.move ?? null));
    return runs.map((run) => scoreRun(run, doWordsCount));
  },
  revealAnswer: () => null,
};

function readSpeech(topic: RukoTopic, { levels, transcript, isDailyLimitReached }: Speech): RukoMove {
  const { spokeMs, longestPauseMs, didFinish } = followTalk(levels);
  const spokenWords = transcript === null ? null : splitWords(transcript);
  return {
    spokeMs,
    longestPauseMs,
    didFinish,
    wordsUsed: spokenWords && topic.surpriseWords.filter((word) => wasSaid(word, spokenWords)).map(({ word }) => word),
    isDailyLimitReached,
    wordsPerMinute:
      spokenWords && spokeMs >= PACE_NEEDS_MS ? Math.round(spokenWords.length / (spokeMs / 60_000)) : null,
  };
}

function scoreRun(run: TimedMove<RukoMove> | undefined, doWordsCount: boolean): StepScore {
  if (!run) return { points: 0, outcome: "missed", skillMarks: [] };
  const { spokeMs, didFinish, wordsUsed } = run.move;
  const wordPoints = doWordsCount ? (wordsUsed ?? []).length * POINTS_PER_WORD : 0;
  const outcome: StepOutcome = didFinish ? "perfect" : spokeMs >= PARTIAL_FROM_MS ? "partial" : "missed";
  return { points: Math.round((spokeMs / 1000) * POINTS_PER_SECOND) + wordPoints, outcome, skillMarks: [] };
}
