import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import type { GameId, TimedMove } from "../src/games/game.ts";
import { GAMES } from "../src/games/registry.ts";

/** The file name comes from the sound itself, so it can't give away the answer. */
export async function saveClip(mp3: Uint8Array): Promise<string> {
  const CLIP_NAME_LENGTH = 10;
  const name = createHash("sha256").update(mp3).digest("hex").slice(0, CLIP_NAME_LENGTH);
  await mkdir("public/clips", { recursive: true });
  await writeFile(`public/clips/${name}.mp3`, mp3);
  return `/clips/${name}.mp3`;
}

export async function saveChallenge(gameId: GameId, steps: unknown[], practiceMoves: TimedMove<unknown>[][]): Promise<string> {
  for (const step of steps) GAMES[gameId].stepSchema.parse(step);
  const challengeId = `${gameId}-${randomUUID().slice(0, 8)}`;
  const path = `challenges/${gameId}/${challengeId}.json`;
  await writeFile(path, `${JSON.stringify({ challengeId, gameId, steps, practiceMoves }, null, 2)}\n`);
  return path;
}

export function pickRandom<T>(choices: readonly T[], count: number): T[] {
  const remaining = [...choices];
  return Array.from({ length: Math.min(count, remaining.length) }, () => {
    const [picked] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
    return picked!;
  });
}

export const randomBetween = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
