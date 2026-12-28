import express, { Router } from "express";
import { deleteRecordingHandler, getRecordingHandler, putRecordingHandler } from "./recordings.controller.ts";

/** A compressed minute is far smaller than this. */
const MAX_RECORDING_SIZE = "2mb";

export const recordingsRouter = Router();
recordingsRouter
  .route("/runs/:runId/recording")
  .get(getRecordingHandler)
  .put(express.raw({ type: "audio/*", limit: MAX_RECORDING_SIZE }), putRecordingHandler)
  .delete(deleteRecordingHandler);
