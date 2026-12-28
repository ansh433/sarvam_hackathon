import { getPlayerProfile } from "../runs/runs.service.ts";
import { createPlayerBodySchema } from "./players.schemas.ts";
import { createPlayer, findPlayerOfRequest } from "./players.service.ts";

export async function createPlayerHandler(request: Request): Promise<Response> {
  const body = createPlayerBodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "invalid_player" }, { status: 400 });
  return Response.json(await createPlayer(body.data), { status: 201 });
}

export async function getMyProfileHandler(request: Request): Promise<Response> {
  const player = await findPlayerOfRequest(request);
  if (!player) return Response.json({ error: "unknown_player" }, { status: 401 });
  return Response.json(await getPlayerProfile(player, Date.now()));
}
