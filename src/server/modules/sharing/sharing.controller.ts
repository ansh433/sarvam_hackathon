import { readFile } from "node:fs/promises";
import type { Request, Response } from "express";
import { z } from "zod";
import { BRAND_LINE, BRAND_NAME } from "../../../brand.ts";
import { GAME_DETAILS } from "../../../games/game-details.ts";
import { env } from "../../shared/env.ts";
import { findRoom } from "../matches/rooms.ts";
import { findRun } from "../runs/runs.repository.ts";
import { runParamsSchema } from "../runs/runs.schemas.ts";
import { CARD_SHAPES, LINK_CARD_SIZE, drawShareCard, escapeXml } from "./share-card.ts";

type LinkPreview = { title: string; description: string; imagePath?: string };

const APP_PAGE = new URL("../../../../dist/index.html", import.meta.url);
const PREVIEW_PLACEHOLDER = "<!-- link-preview -->";
const ONE_YEAR_SECONDS = 31_536_000;

export async function getAppPageHandler(req: Request, res: Response): Promise<void> {
  await sendAppPage(req, res, { title: BRAND_NAME, description: BRAND_LINE });
}

export async function getDarePageHandler(req: Request, res: Response): Promise<void> {
  const params = runParamsSchema.safeParse(req.params);
  const run = params.success ? await findRun(params.data.runId) : null;
  // The app itself explains a missing run, so the page still opens.
  if (!run) return getAppPageHandler(req, res);
  const game = GAME_DETAILS[run.gameId];
  await sendAppPage(req, res, {
    title: `${run.player.name} scored ${run.totalPoints} in ${game.name}`,
    description: game.dare,
    imagePath: `/r/${run.runId}/card.png`,
  });
}

export async function getRoomPageHandler(req: Request, res: Response): Promise<void> {
  const room = findRoom(String(req.params.roomCode));
  if (!room) return getAppPageHandler(req, res);
  const game = GAME_DETAILS[room.gameId];
  await sendAppPage(req, res, {
    title: `${room.host.name} is waiting for you in ${game.name}`,
    description: `${game.tagline} Tap to play live, no sign-up.`,
  });
}

export async function getShareCardHandler(req: Request, res: Response): Promise<void> {
  const params = runParamsSchema.safeParse(req.params);
  const shape = z.enum(CARD_SHAPES).default("link").safeParse(req.query.shape);
  const run = params.success && shape.success ? await findRun(params.data.runId) : null;
  if (!run || !shape.success) {
    res.status(404).end();
    return;
  }
  // A finished run never changes, so its card is drawn once and cached.
  res
    .type("png")
    .set("cache-control", `public, max-age=${ONE_YEAR_SECONDS}, immutable`)
    .send(drawShareCard(run, shape.data));
}

async function sendAppPage(req: Request, res: Response, preview: LinkPreview): Promise<void> {
  const page = await readFile(APP_PAGE, "utf8");
  const origin = env.PUBLIC_URL?.replace(/\/$/, "") || `${req.protocol}://${req.get("host")}`;
  const meta = (property: string, content: string | number) =>
    `<meta property="${property}" content="${escapeXml(String(content))}">`;
  const tags = [
    `<title>${escapeXml(preview.title)}</title>`,
    `<meta name="description" content="${escapeXml(preview.description)}">`,
    meta("og:title", preview.title),
    meta("og:description", preview.description),
    meta("og:site_name", BRAND_NAME),
    meta("og:type", "website"),
    meta("og:url", origin + req.path),
  ];
  if (preview.imagePath) {
    tags.push(
      meta("og:image", origin + preview.imagePath),
      meta("og:image:width", LINK_CARD_SIZE.width),
      meta("og:image:height", LINK_CARD_SIZE.height),
      `<meta name="twitter:card" content="summary_large_image">`,
    );
  }
  res.type("html").send(page.replace(PREVIEW_PLACEHOLDER, tags.join("\n")));
}
