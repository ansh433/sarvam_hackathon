import { db } from "../../shared/db.ts";
import type { AudioType } from "./recordings.schemas.ts";

export async function upsertRecording(runId: string, audioType: AudioType, audio: Buffer): Promise<void> {
  await db.query(
    `insert into recordings (run_id, audio_type, audio) values ($1, $2, $3)
     on conflict (run_id) do update set audio_type = excluded.audio_type, audio = excluded.audio`,
    [runId, audioType, audio],
  );
}

export async function deleteRecording(runId: string): Promise<void> {
  await db.query("delete from recordings where run_id = $1", [runId]);
}

export async function findRecording(runId: string): Promise<{ audioType: AudioType; audio: Buffer } | null> {
  const { rows } = await db.query<{ audio_type: AudioType; audio: Buffer }>(
    "select audio_type, audio from recordings where run_id = $1",
    [runId],
  );
  return rows[0] ? { audioType: rows[0].audio_type, audio: rows[0].audio } : null;
}

export async function hasRecording(runId: string): Promise<boolean> {
  const { rowCount } = await db.query("select 1 from recordings where run_id = $1", [runId]);
  return rowCount === 1;
}
