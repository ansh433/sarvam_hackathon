import type { Request, Response } from "express";
import { getPlayerProfile } from "../runs/runs.service.ts";
import { createPlayerBodySchema } from "./players.schemas.ts";
import { createPlayer, findPlayerOfRequest } from "./players.service.ts";

export async function createPlayerHandler(req: Request, res: Response): Promise<void> {
  const body = createPlayerBodySchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "invalid_player" });
    return;
  }
  res.status(201).json(await createPlayer(body.data));
}

export async function getMyProfileHandler(req: Request, res: Response): Promise<void> {
  const player = await findPlayerOfRequest(req);
  if (!player) {
    res.status(401).json({ error: "unknown_player" });
    return;
  }
  res.json(await getPlayerProfile(player, Date.now()));
}
