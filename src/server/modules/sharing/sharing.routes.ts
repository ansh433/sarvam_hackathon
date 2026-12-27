import { Router } from "express";
import {
  getAppPageHandler,
  getDarePageHandler,
  getRoomPageHandler,
  getShareCardHandler,
} from "./sharing.controller.ts";

export const sharingRouter = Router();
sharingRouter.get("/r/:runId", getDarePageHandler);
sharingRouter.get("/r/:runId/card.png", getShareCardHandler);
sharingRouter.get("/room/:roomCode", getRoomPageHandler);
sharingRouter.get("/", getAppPageHandler);
