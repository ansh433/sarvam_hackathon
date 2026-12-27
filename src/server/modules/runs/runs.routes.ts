import { Router } from "express";
import { getGameRankingsHandler, getRunHandler } from "./runs.controller.ts";

export const runsRouter = Router();
runsRouter.get("/runs/:runId", getRunHandler);
runsRouter.get("/games/:gameId/rankings", getGameRankingsHandler);
