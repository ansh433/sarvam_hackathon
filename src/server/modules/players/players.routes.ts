import { Router } from "express";
import { createPlayerHandler, getMyProfileHandler } from "./players.controller.ts";

export const playersRouter = Router();
playersRouter.post("/", createPlayerHandler);
playersRouter.get("/me", getMyProfileHandler);
