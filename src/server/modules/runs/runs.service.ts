import type { StepScore } from "../../../games/game.ts";
import type { LanguageCode } from "../../../games/languages.ts";
import type { DailyPlace, LanguageTally, PlayerProfile, PublicPlayer } from "../../../protocol/messages.ts";
import { inTransaction } from "../../shared/db.ts";
import { getIndiaDay, getPreviousDay } from "../../shared/india-day.ts";
import { STARTING_RATING, calculateRatingChange } from "./ratings.ts";
import {
  addRatingChange,
  addToLanguageTally,
  countRunsAndWins,
  getDailyPlace,
  insertDailyEntryIfFirst,
  insertMatchIfNew,
  insertRun,
  listDaysPlayed,
  listLanguageTallies,
  lockRatings,
} from "./runs.repository.ts";
import type { FinishedMatchRecord } from "./runs.types.ts";

export type SavedMatch = {
  ratingChanges: Map<string, number>;
  dailyPlaces: Map<string, DailyPlace>;
};

/** Safe to call twice for one match: the second call finds it saved and changes nothing. */
export async function saveFinishedMatch(match: FinishedMatchRecord): Promise<SavedMatch> {
  const ratingChanges = new Map<string, number>();
  const firstDailyPlayerIds = new Set<string>();
  const day = getIndiaDay(match.finishedAtMs);

  await inTransaction(async (tx) => {
    const isNew = await insertMatchIfNew(tx, match);
    if (!isNew) return;

    for (const run of match.runs) {
      await insertRun(tx, run);
      for (const tally of tallyLanguages(run.stepScores)) await addToLanguageTally(tx, run.player.playerId, tally);
      if (match.mode === "daily" && (await insertDailyEntryIfFirst(tx, run, day))) {
        firstDailyPlayerIds.add(run.player.playerId);
      }
    }

    // Recordings can be replayed on purpose, so only two people playing live can move a rating.
    const [first, second] = match.runs;
    if (match.mode === "live" && first && second) {
      const ratings = await lockRatings(tx, match.gameId, [first.player.playerId, second.player.playerId]);
      const firstRating = ratings.get(first.player.playerId) ?? STARTING_RATING;
      const secondRating = ratings.get(second.player.playerId) ?? STARTING_RATING;
      const outcome =
        first.totalPoints === second.totalPoints ? "draw" : first.totalPoints > second.totalPoints ? "win" : "loss";
      const change = calculateRatingChange(firstRating, secondRating, outcome);
      ratingChanges.set(first.player.playerId, change);
      ratingChanges.set(second.player.playerId, -change);
      for (const [playerId, ratingChange] of ratingChanges) {
        await addRatingChange(tx, match.gameId, playerId, STARTING_RATING, ratingChange);
      }
    }
  });

  const dailyPlaces = new Map<string, DailyPlace>();
  if (match.mode === "daily") {
    for (const run of match.runs) {
      const { playerId } = run.player;
      dailyPlaces.set(
        playerId,
        firstDailyPlayerIds.has(playerId)
          ? { status: "ranked", ...(await getDailyPlace(match.gameId, day, run.totalPoints)) }
          : { status: "already_played_today" },
      );
    }
  }
  return { ratingChanges, dailyPlaces };
}

function tallyLanguages(stepScores: StepScore[]): LanguageTally[] {
  const tallies = new Map<LanguageCode, LanguageTally>();
  for (const { language, isCorrect } of stepScores.flatMap((score) => score.skillMarks)) {
    const tally = tallies.get(language) ?? { language, correctCount: 0, attemptCount: 0 };
    tally.attemptCount += 1;
    if (isCorrect) tally.correctCount += 1;
    tallies.set(language, tally);
  }
  return [...tallies.values()];
}

export async function getPlayerProfile(player: PublicPlayer, nowMs: number): Promise<PlayerProfile> {
  const [counts, languages, daysPlayed] = await Promise.all([
    countRunsAndWins(player.playerId),
    listLanguageTallies(player.playerId),
    listDaysPlayed(player.playerId),
  ]);
  return { player, ...counts, languages, dayStreak: countDayStreak(daysPlayed, getIndiaDay(nowMs)) };
}

/** A streak survives until the end of today, so not having played yet today doesn't show as zero. */
export function countDayStreak(daysPlayedNewestFirst: string[], today: string): number {
  let expectedDay = daysPlayedNewestFirst[0] === today ? today : getPreviousDay(today);
  let streak = 0;
  for (const day of daysPlayedNewestFirst) {
    if (day !== expectedDay) break;
    streak += 1;
    expectedDay = getPreviousDay(expectedDay);
  }
  return streak;
}
