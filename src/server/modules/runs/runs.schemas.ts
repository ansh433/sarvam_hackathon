import { z } from "zod";
import { GAME_IDS } from "../../../games/game.ts";

export const runParamsSchema = z.object({ runId: z.uuid() });
export const gameParamsSchema = z.object({ gameId: z.enum(GAME_IDS) });
