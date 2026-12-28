import { db } from "../../shared/db.ts";
import { env } from "../../shared/env.ts";

const SECONDS_PER_DAY_LIMIT = env.SPEECH_MINUTES_PER_DAY * 60;

/** Counts the seconds only if they fit in the day's limit. One statement, so players finishing together can't overspend. */
export async function reserveSpeechSeconds(day: string, seconds: number): Promise<boolean> {
  const { rowCount } = await db.query(
    `insert into speech_usage as usage (day, seconds)
     select $1::text, $2::integer where $2::integer <= $3::numeric
     on conflict (day) do update set seconds = usage.seconds + excluded.seconds
     where usage.seconds + excluded.seconds <= $3::numeric`,
    [day, seconds, SECONDS_PER_DAY_LIMIT],
  );
  return rowCount === 1;
}
