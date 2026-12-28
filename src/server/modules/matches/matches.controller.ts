import type { Request, Response } from "express";
import { findPlayerOfRequest } from "../players/players.service.ts";
import { speechParamsSchema } from "./matches.schemas.ts";
import { submitSpeech, type SubmitMoveOutcome } from "./matches.service.ts";

const STATUS_BY_OUTCOME: Record<SubmitMoveOutcome, number> = {
  accepted: 204,
  already_submitted: 204,
  too_late: 409,
  invalid_move: 400,
};

/** Recordings are too big for the live connection, so they arrive as an ordinary upload. */
export async function submitSpeechHandler(req: Request, res: Response): Promise<void> {
  const player = await findPlayerOfRequest(req);
  if (!player) {
    res.status(401).json({ error: "unknown_player" });
    return;
  }
  const params = speechParamsSchema.safeParse(req.params);
  const samples = Buffer.isBuffer(req.body) ? readSamples(req.body) : null;
  if (!params.success || !samples) {
    res.status(400).json({ error: "invalid_recording" });
    return;
  }
  const outcome = await submitSpeech(player.playerId, { ...params.data, samples });
  res.status(STATUS_BY_OUTCOME[outcome]).end();
}

function readSamples(body: Buffer): Int16Array | null {
  if (body.length % Int16Array.BYTES_PER_ELEMENT !== 0) return null;
  // Copied, because a view needs the bytes to start on an even address.
  return new Int16Array(new Uint8Array(body).buffer);
}
