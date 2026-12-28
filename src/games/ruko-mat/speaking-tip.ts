import type { RukoMove } from "./ruko-mat.types.ts";

const LONG_PAUSE_MS = 1_200;
const FAST_WORDS_PER_MINUTE = 180;
const SLOW_WORDS_PER_MINUTE = 90;
const SHORT_RUN_MS = 15_000;

/** One thing to try next time, picked by fixed rules from the player's own numbers. */
export function pickSpeakingTip({ spokeMs, longestPauseMs, didFinish, wordsUsed, wordsPerMinute }: RukoMove): string {
  if (spokeMs === 0) return "Say anything to begin, even the topic itself. The first word is the hardest.";
  if (spokeMs < SHORT_RUN_MS) return 'Start with a story, not an opinion: "Last week, I..." Stories carry themselves.';
  if (wordsPerMinute !== null && wordsPerMinute > FAST_WORDS_PER_MINUTE)
    return "You talk fast. Slow down and your ideas last longer.";
  if (longestPauseMs >= LONG_PAUSE_MS) return "When you're stuck, repeat your last three words. It buys you a second.";
  if (wordsUsed?.length === 0) return 'Grab a surprise word the moment it lands: "That reminds me of..."';
  if (wordsPerMinute !== null && wordsPerMinute < SLOW_WORDS_PER_MINUTE)
    return "Give an example after every point. It fills time and helps people remember.";
  if (!didFinish) return 'Running dry? Argue the other side: "But some people would say..."';
  return "A full minute! Next time, end on one clear line people will remember.";
}
