import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { App } from "../../../client/App.tsx";
import { GAME_DETAILS } from "../../../games/game-details.ts";
import { gameParamsSchema } from "../../../modules/runs/runs.schemas.ts";

type GameRoute = { params: Promise<{ gameId: string }> };

export async function generateMetadata({ params }: GameRoute): Promise<Metadata> {
  const parsed = gameParamsSchema.safeParse(await params);
  if (!parsed.success) return {};
  const { name, tagline } = GAME_DETAILS[parsed.data.gameId];
  return { title: name, description: tagline, openGraph: { title: name, description: tagline } };
}

export default async function GamePage({ params }: GameRoute) {
  if (!gameParamsSchema.safeParse(await params).success) notFound();
  return <App />;
}
