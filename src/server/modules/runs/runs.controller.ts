import type { Request, Response } from "express";
import type { SharedRun } from "../../../protocol/messages.ts";
import { getIndiaDay } from "../../shared/india-day.ts";
import { findRun, listDailyRanking, listDuelRanking } from "./runs.repository.ts";
import { gameParamsSchema, runParamsSchema } from "./runs.schemas.ts";

const RANKING_LENGTH = 50;

export async function getRunHandler(req: Request, res: Response): Promise<void> {
  const params = runParamsSchema.safeParse(req.params);
  const run = params.success ? await findRun(params.data.runId) : null;
  if (!run) {
    res.status(404).json({ error: "run_not_found" });
    return;
  }
  const { runId, gameId, player, totalPoints, stepScores } = run;
  // The moves stay on the server, or a friend could read the answers before playing.
  res.json({ runId, gameId, player, totalPoints, stepScores } satisfies SharedRun);
}

export async function getGameRankingsHandler(req: Request, res: Response): Promise<void> {
  const params = gameParamsSchema.safeParse(req.params);
  if (!params.success) {
    res.status(404).json({ error: "game_not_found" });
    return;
  }
  const { gameId } = params.data;
  const [today, duels] = await Promise.all([
    listDailyRanking(gameId, getIndiaDay(Date.now()), RANKING_LENGTH),
    listDuelRanking(gameId, RANKING_LENGTH),
  ]);
  res.json({ today, duels });
}
