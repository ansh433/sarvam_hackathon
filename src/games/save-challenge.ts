import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import type { GameId, TimedMove } from "./game.ts";
import { GAMES } from "./registry.ts";

const CLIPS_DIR = "public/clips";
const NAME_LENGTH = 10;

/**
 * Speaks a line only if it was never spoken before, so no voice is paid for twice.
 * The file is named after the request. That also hides the answer from anyone reading the address.
 */
export async function speakOnce(request: object, speak: () => Promise<Uint8Array>): Promise<string> {
  const name = createHash("sha256").update(JSON.stringify(request)).digest("hex").slice(0, NAME_LENGTH);
  const file = `${CLIPS_DIR}/${name}.mp3`;
  if (!existsSync(file)) {
    const mp3 = await speak();
    await mkdir(CLIPS_DIR, { recursive: true });
    await writeFile(file, mp3);
  }
  return `/clips/${name}.mp3`;
}

export async function saveChallenge(
  gameId: GameId,
  steps: unknown[],
  practiceMoves: TimedMove<unknown>[][],
): Promise<string> {
  for (const step of steps) GAMES[gameId].stepSchema.parse(step);
  const challengeId = `${gameId}-${randomUUID().slice(0, 8)}`;
  await mkdir(`challenges/${gameId}`, { recursive: true });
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
