import type { SharedRun } from "../../protocol/messages.ts";
import { getIndiaDay } from "../../shared/india-day.ts";
import { findRun, listDailyRanking, listDuelRanking } from "./runs.repository.ts";
import { gameParamsSchema, runParamsSchema } from "./runs.schemas.ts";

const RANKING_LENGTH = 50;

export async function getRunHandler(_request: Request, route: { params: Promise<unknown> }): Promise<Response> {
  const params = runParamsSchema.safeParse(await route.params);
  const run = params.success ? await findRun(params.data.runId) : null;
  if (!run) return Response.json({ error: "run_not_found" }, { status: 404 });
  const { runId, gameId, player, totalPoints, stepScores } = run;
  // The moves stay on the server, or a friend could read the answers before playing.
  return Response.json({ runId, gameId, player, totalPoints, stepScores } satisfies SharedRun);
}

export async function getGameRankingsHandler(
  _request: Request,
  route: { params: Promise<unknown> },
): Promise<Response> {
  const params = gameParamsSchema.safeParse(await route.params);
  if (!params.success) return Response.json({ error: "game_not_found" }, { status: 404 });
  const { gameId } = params.data;
  const [today, duels] = await Promise.all([
    listDailyRanking(gameId, getIndiaDay(Date.now()), RANKING_LENGTH),
    listDuelRanking(gameId, RANKING_LENGTH),
  ]);
  return Response.json({ today, duels });
}
