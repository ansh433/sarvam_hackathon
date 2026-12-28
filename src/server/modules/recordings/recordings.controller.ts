import type { Request, Response } from "express";
import { findPlayerOfRequest } from "../players/players.service.ts";
import { findRun } from "../runs/runs.repository.ts";
import { runParamsSchema } from "../runs/runs.schemas.ts";
import { deleteRecording, findRecording, upsertRecording } from "./recordings.repository.ts";
import { audioTypeSchema } from "./recordings.schemas.ts";

/** Saved only when the player asks for it. Nothing they say is kept otherwise. */
export async function putRecordingHandler(req: Request, res: Response): Promise<void> {
  const runId = await findOwnRunId(req, res);
  if (!runId) return;
  const audioType = audioTypeSchema.safeParse(req.headers["content-type"]?.split(";")[0]);
  if (!audioType.success || !Buffer.isBuffer(req.body) || req.body.length === 0) {
    res.status(400).json({ error: "invalid_recording" });
    return;
  }
  await upsertRecording(runId, audioType.data, req.body);
  res.status(204).end();
}

export async function deleteRecordingHandler(req: Request, res: Response): Promise<void> {
  const runId = await findOwnRunId(req, res);
  if (!runId) return;
  await deleteRecording(runId);
  res.status(204).end();
}

export async function getRecordingHandler(req: Request, res: Response): Promise<void> {
  const params = runParamsSchema.safeParse(req.params);
  const recording = params.success ? await findRecording(params.data.runId) : null;
  if (!recording) {
    res.status(404).json({ error: "recording_not_found" });
    return;
  }
  // Not cached, so taking a recording back works straight away.
  res.type(recording.audioType).set({ "cache-control": "no-store", "x-content-type-options": "nosniff" }).send(recording.audio);
}

async function findOwnRunId(req: Request, res: Response): Promise<string | null> {
  const player = await findPlayerOfRequest(req);
  if (!player) {
    res.status(401).json({ error: "unknown_player" });
    return null;
  }
  const params = runParamsSchema.safeParse(req.params);
  const run = params.success ? await findRun(params.data.runId) : null;
  if (run?.player.playerId !== player.playerId) {
    res.status(404).json({ error: "run_not_found" });
    return null;
  }
  return run.runId;
}
