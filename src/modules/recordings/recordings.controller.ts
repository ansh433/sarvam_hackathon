import { readBodyUpTo } from "../../shared/read-body.ts";
import { findPlayerOfRequest } from "../players/players.service.ts";
import { findRun } from "../runs/runs.repository.ts";
import { runParamsSchema } from "../runs/runs.schemas.ts";
import { deleteRecording, findRecording, upsertRecording } from "./recordings.repository.ts";
import { audioTypeSchema } from "./recordings.schemas.ts";

type RunRoute = { params: Promise<unknown> };

/** A compressed minute is far smaller than this. */
const MAX_RECORDING_BYTES = 2 * 1024 * 1024;

/** Saved only when the player asks for it. Nothing they say is kept otherwise. */
export async function putRecordingHandler(request: Request, route: RunRoute): Promise<Response> {
  const own = await findOwnRunId(request, route);
  if (own.status !== "found") return refuse(own.status);
  const audioType = audioTypeSchema.safeParse(request.headers.get("content-type")?.split(";")[0]);
  const audio = await readBodyUpTo(request, MAX_RECORDING_BYTES);
  if (!audioType.success || !audio?.length) return Response.json({ error: "invalid_recording" }, { status: 400 });
  await upsertRecording(own.runId, audioType.data, audio);
  return new Response(null, { status: 204 });
}

export async function deleteRecordingHandler(request: Request, route: RunRoute): Promise<Response> {
  const own = await findOwnRunId(request, route);
  if (own.status !== "found") return refuse(own.status);
  await deleteRecording(own.runId);
  return new Response(null, { status: 204 });
}

export async function getRecordingHandler(_request: Request, route: RunRoute): Promise<Response> {
  const params = runParamsSchema.safeParse(await route.params);
  const recording = params.success ? await findRecording(params.data.runId) : null;
  if (!recording) return Response.json({ error: "recording_not_found" }, { status: 404 });
  // Not cached, so taking a recording back works straight away.
  return new Response(new Uint8Array(recording.audio), {
    headers: {
      "content-type": recording.audioType,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

type OwnRun = { status: "found"; runId: string } | { status: "unknown_player" } | { status: "run_not_found" };

async function findOwnRunId(request: Request, route: RunRoute): Promise<OwnRun> {
  const player = await findPlayerOfRequest(request);
  if (!player) return { status: "unknown_player" };
  const params = runParamsSchema.safeParse(await route.params);
  const run = params.success ? await findRun(params.data.runId) : null;
  return run?.player.playerId === player.playerId ? { status: "found", runId: run.runId } : { status: "run_not_found" };
}

const refuse = (error: "unknown_player" | "run_not_found") =>
  Response.json({ error }, { status: error === "unknown_player" ? 401 : 404 });
