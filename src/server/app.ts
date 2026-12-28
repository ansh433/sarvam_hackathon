import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import { matchesRouter } from "./modules/matches/matches.routes.ts";
import { playersRouter } from "./modules/players/players.routes.ts";
import { recordingsRouter } from "./modules/recordings/recordings.routes.ts";
import { runsRouter } from "./modules/runs/runs.routes.ts";
import { sharingRouter } from "./modules/sharing/sharing.routes.ts";

const BUILT_APP_DIR = fileURLToPath(new URL("../../dist", import.meta.url));

export const app = express();
// The host's proxy ends HTTPS, and shared links must say https.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/players", express.json({ limit: "4kb" }), playersRouter);
app.use("/api/matches", matchesRouter);
app.use("/api", runsRouter, recordingsRouter);
app.use(sharingRouter);
// index is off because the home page goes through sharingRouter, which fills in its link preview.
app.use("/assets", express.static(`${BUILT_APP_DIR}/assets`, { immutable: true, maxAge: "1y" }));
app.use(express.static(BUILT_APP_DIR, { index: false, maxAge: "1h" }));

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "server_error" });
});
