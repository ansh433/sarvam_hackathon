import express, { Router } from "express";
import { SPEECH_SAMPLE_RATE } from "../../../games/speech.ts";
import { submitSpeechHandler } from "./matches.controller.ts";

const LONGEST_RECORDING_SECONDS = 65;
const MAX_RECORDING_BYTES = LONGEST_RECORDING_SECONDS * SPEECH_SAMPLE_RATE * Int16Array.BYTES_PER_ELEMENT;

export const matchesRouter = Router();
matchesRouter.post(
  "/:matchId/steps/:stepIndex/speech",
  express.raw({ type: "application/octet-stream", limit: MAX_RECORDING_BYTES }),
  submitSpeechHandler,
);
