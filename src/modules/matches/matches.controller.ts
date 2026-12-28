import { SPEECH_SAMPLE_RATE } from "../../games/speech.ts";
import { readBodyUpTo } from "../../shared/read-body.ts";
import { findPlayerOfRequest } from "../players/players.service.ts";
import { speechParamsSchema } from "./matches.schemas.ts";
import { type SubmitMoveOutcome, submitSpeech } from "./matches.service.ts";

const LONGEST_RECORDING_SECONDS = 65;
const MAX_RECORDING_BYTES = LONGEST_RECORDING_SECONDS * SPEECH_SAMPLE_RATE * Int16Array.BYTES_PER_ELEMENT;

const STATUS_BY_OUTCOME: Record<SubmitMoveOutcome, number> = {
  accepted: 204,
  already_submitted: 204,
  too_late: 409,
  invalid_move: 400,
};

/** Recordings are too big for the live connection, so they arrive as an ordinary upload. */
export async function submitSpeechHandler(request: Request, route: { params: Promise<unknown> }): Promise<Response> {
  const player = await findPlayerOfRequest(request);
  if (!player) return Response.json({ error: "unknown_player" }, { status: 401 });
  const params = speechParamsSchema.safeParse(await route.params);
  const body = await readBodyUpTo(request, MAX_RECORDING_BYTES);
  const isWholeSamples = body !== null && body.length % Int16Array.BYTES_PER_ELEMENT === 0;
  if (!params.success || !isWholeSamples) return Response.json({ error: "invalid_recording" }, { status: 400 });

  // Copied, because a view needs the bytes to start on an even address.
  const samples = new Int16Array(new Uint8Array(body).buffer);
  const outcome = await submitSpeech(player.playerId, { ...params.data, samples });
  return new Response(null, { status: STATUS_BY_OUTCOME[outcome] });
}
