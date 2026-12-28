import { z } from "zod";
import { findRun } from "../runs/runs.repository.ts";
import { runParamsSchema } from "../runs/runs.schemas.ts";
import { CARD_SHAPES, drawShareCard } from "./share-card.ts";

const ONE_YEAR_SECONDS = 31_536_000;

export async function getShareCardHandler(request: Request, route: { params: Promise<unknown> }): Promise<Response> {
  const params = runParamsSchema.safeParse(await route.params);
  const requestedShape = new URL(request.url).searchParams.get("shape") ?? "link";
  const shape = z.enum(CARD_SHAPES).safeParse(requestedShape);
  const run = params.success && shape.success ? await findRun(params.data.runId) : null;
  if (!run || !shape.success) return new Response(null, { status: 404 });
  // A finished run never changes, so its card is drawn once and cached.
  return new Response(new Uint8Array(drawShareCard(run, shape.data)), {
    headers: { "content-type": "image/png", "cache-control": `public, max-age=${ONE_YEAR_SECONDS}, immutable` },
  });
}
