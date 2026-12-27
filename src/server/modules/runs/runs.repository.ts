import type { GameId, StepScore, TimedMove } from "../../../games/game.ts";
import type { LanguageCode } from "../../../games/languages.ts";
import type { PlayerFace } from "../../../protocol/faces.ts";
import type { LanguageTally, RankingRow } from "../../../protocol/messages.ts";
import { db, type Db } from "../../shared/db.ts";
import type { FinishedMatchRecord, Run } from "./runs.types.ts";

type RunRow = {
  run_id: string;
  match_id: string;
  player_id: string;
  name: string;
  face: PlayerFace;
  game_id: GameId;
  challenge_id: string;
  total_points: number;
  is_win: boolean;
  moves_by_step: TimedMove<unknown>[][];
  step_scores: StepScore[];
};

const toRun = (row: RunRow): Run => ({
  runId: row.run_id,
  matchId: row.match_id,
  player: { playerId: row.player_id, name: row.name, face: row.face },
  gameId: row.game_id,
  challengeId: row.challenge_id,
  totalPoints: row.total_points,
  isWin: row.is_win,
  movesByStep: row.moves_by_step,
  stepScores: row.step_scores,
});

const SELECT_RUN = "select runs.*, players.name, players.face from runs join players using (player_id)";

export async function insertMatchIfNew(tx: Db, match: FinishedMatchRecord): Promise<boolean> {
  const { rowCount } = await tx.query(
    "insert into matches (match_id, game_id, challenge_id, mode) values ($1, $2, $3, $4) on conflict do nothing",
    [match.matchId, match.gameId, match.challengeId, match.mode],
  );
  return rowCount === 1;
}

export async function insertRun(tx: Db, run: Run): Promise<void> {
  await tx.query(
    `insert into runs (run_id, match_id, player_id, game_id, challenge_id, total_points, is_win, moves_by_step, step_scores)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      run.runId,
      run.matchId,
      run.player.playerId,
      run.gameId,
      run.challengeId,
      run.totalPoints,
      run.isWin,
      JSON.stringify(run.movesByStep),
      JSON.stringify(run.stepScores),
    ],
  );
}

export async function findRun(runId: string): Promise<Run | null> {
  const { rows } = await db.query<RunRow>(`${SELECT_RUN} where run_id = $1`, [runId]);
  return rows[0] ? toRun(rows[0]) : null;
}

/** A recent run by somebody else, picked at random so a newcomer doesn't always meet the same person. */
export async function findRecordingToRace(challengeId: string, playerId: string): Promise<Run | null> {
  const RECENT_RUNS = 30;
  const { rows } = await db.query<RunRow>(
    `select * from (
       ${SELECT_RUN}
       where challenge_id = $1 and player_id <> $2 and total_points > 0
       order by finished_at desc limit $3
     ) recent order by random() limit 1`,
    [challengeId, playerId, RECENT_RUNS],
  );
  return rows[0] ? toRun(rows[0]) : null;
}

export async function listPlayedChallengeIds(gameId: GameId, playerIds: string[]): Promise<Set<string>> {
  const { rows } = await db.query<{ challenge_id: string }>(
    "select distinct challenge_id from runs where game_id = $1 and player_id = any($2::uuid[])",
    [gameId, playerIds],
  );
  return new Set(rows.map((row) => row.challenge_id));
}

export async function insertDailyEntryIfFirst(tx: Db, run: Run, day: string): Promise<boolean> {
  const { rowCount } = await tx.query(
    `insert into daily_entries (game_id, day, player_id, run_id, total_points) values ($1, $2, $3, $4, $5)
     on conflict do nothing`,
    [run.gameId, day, run.player.playerId, run.runId, run.totalPoints],
  );
  return rowCount === 1;
}

export async function getDailyPlace(
  gameId: GameId,
  day: string,
  totalPoints: number,
): Promise<{ place: number; playerCount: number }> {
  const { rows } = await db.query<{ place: number; player_count: number }>(
    `select 1 + count(*) filter (where total_points > $3)::int as place, count(*)::int as player_count
     from daily_entries where game_id = $1 and day = $2`,
    [gameId, day, totalPoints],
  );
  return { place: rows[0]!.place, playerCount: rows[0]!.player_count };
}

type RankingDbRow = { player_id: string; name: string; face: PlayerFace; score: number; place: number };

const toRankingRow = (row: RankingDbRow): RankingRow => ({
  player: { playerId: row.player_id, name: row.name, face: row.face },
  score: row.score,
  place: row.place,
});

export async function listDailyRanking(gameId: GameId, day: string, limit: number): Promise<RankingRow[]> {
  const { rows } = await db.query<RankingDbRow>(
    `select player_id, name, face, total_points as score, rank() over (order by total_points desc)::int as place
     from daily_entries join players using (player_id)
     where game_id = $1 and day = $2 order by place, name limit $3`,
    [gameId, day, limit],
  );
  return rows.map(toRankingRow);
}

export async function listDuelRanking(gameId: GameId, limit: number): Promise<RankingRow[]> {
  const { rows } = await db.query<RankingDbRow>(
    `select player_id, name, face, rating as score, rank() over (order by rating desc)::int as place
     from ratings join players using (player_id)
     where game_id = $1 order by place, name limit $2`,
    [gameId, limit],
  );
  return rows.map(toRankingRow);
}

/** Locks the rows, so two matches finishing together can't overwrite each other's change. */
export async function lockRatings(tx: Db, gameId: GameId, playerIds: string[]): Promise<Map<string, number>> {
  const { rows } = await tx.query<{ player_id: string; rating: number }>(
    "select player_id, rating from ratings where game_id = $1 and player_id = any($2::uuid[]) order by player_id for update",
    [gameId, playerIds],
  );
  return new Map(rows.map((row) => [row.player_id, row.rating]));
}

export async function addRatingChange(
  tx: Db,
  gameId: GameId,
  playerId: string,
  startingRating: number,
  ratingChange: number,
): Promise<void> {
  await tx.query(
    `insert into ratings (game_id, player_id, rating, duel_count) values ($1, $2, $3::int + $4::int, 1)
     on conflict (game_id, player_id)
     do update set rating = ratings.rating + $4, duel_count = ratings.duel_count + 1`,
    [gameId, playerId, startingRating, ratingChange],
  );
}

export async function addToLanguageTally(tx: Db, playerId: string, tally: LanguageTally): Promise<void> {
  await tx.query(
    `insert into language_tallies (player_id, language, correct_count, attempt_count) values ($1, $2, $3, $4)
     on conflict (player_id, language) do update set
       correct_count = language_tallies.correct_count + excluded.correct_count,
       attempt_count = language_tallies.attempt_count + excluded.attempt_count`,
    [playerId, tally.language, tally.correctCount, tally.attemptCount],
  );
}

export async function listLanguageTallies(playerId: string): Promise<LanguageTally[]> {
  const { rows } = await db.query<{ language: LanguageCode; correct_count: number; attempt_count: number }>(
    "select language, correct_count, attempt_count from language_tallies where player_id = $1 order by language",
    [playerId],
  );
  return rows.map((row) => ({
    language: row.language,
    correctCount: row.correct_count,
    attemptCount: row.attempt_count,
  }));
}

export async function countRunsAndWins(playerId: string): Promise<{ runCount: number; winCount: number }> {
  const { rows } = await db.query<{ run_count: number; win_count: number }>(
    "select count(*)::int as run_count, count(*) filter (where is_win)::int as win_count from runs where player_id = $1",
    [playerId],
  );
  return { runCount: rows[0]!.run_count, winCount: rows[0]!.win_count };
}

/** Newest first, as India-time days like 2026-12-28. */
export async function listDaysPlayed(playerId: string): Promise<string[]> {
  const { rows } = await db.query<{ day: string }>(
    `select distinct to_char(finished_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as day
     from runs where player_id = $1 order by day desc`,
    [playerId],
  );
  return rows.map((row) => row.day);
}
