import type { Metadata } from "next";
import { GAME_DETAILS } from "../../games/game-details.ts";
import { findRoom } from "../matches/rooms.ts";
import { findRun } from "../runs/runs.repository.ts";
import { runParamsSchema } from "../runs/runs.schemas.ts";
import { LINK_CARD_SIZE } from "./share-card.ts";

/** What a chat app shows under a dare link. Empty for a missing run: the page itself explains that. */
export async function describeDareLink(params: unknown): Promise<Metadata> {
  const parsed = runParamsSchema.safeParse(params);
  const run = parsed.success ? await findRun(parsed.data.runId) : null;
  if (!run) return {};
  const game = GAME_DETAILS[run.gameId];
  const title = `${run.player.name} scored ${run.totalPoints} in ${game.name}`;
  return {
    title,
    description: game.dare,
    openGraph: { title, description: game.dare, images: [{ url: `/r/${run.runId}/card.png`, ...LINK_CARD_SIZE }] },
    twitter: { card: "summary_large_image" },
  };
}

export function describeRoomLink(roomCode: string): Metadata {
  const room = findRoom(roomCode);
  if (!room) return {};
  const game = GAME_DETAILS[room.gameId];
  const title = `${room.host.name} is waiting for you in ${game.name}`;
  const description = `${game.tagline} Tap to play live, no sign-up.`;
  return { title, description, openGraph: { title, description } };
}
