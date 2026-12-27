import { readFileSync, readdirSync } from "node:fs";
import { z } from "zod";
import { GAME_IDS, type GameId, type TimedMove } from "../../../games/game.ts";
import { GAMES } from "../../../games/registry.ts";
import { countIndiaDaysSinceEpoch } from "../../shared/india-day.ts";

export type Challenge = {
  challengeId: string;
  gameId: GameId;
  steps: unknown[];
  /** A complete run for a newcomer to race while no real recording exists. */
  practiceMoves: TimedMove<unknown>[][];
};

const CHALLENGES_DIR = new URL("../../../../challenges/", import.meta.url);

/** Challenges are made ahead of time and checked by a person, so a match never waits for an AI. */
const challengesByGame = new Map(GAME_IDS.map((gameId) => [gameId, readChallenges(gameId)]));

function readChallenges(gameId: GameId): Challenge[] {
  const { stepSchema, moveSchema } = GAMES[gameId];
  const challengeSchema = z.object({
    challengeId: z.string().min(1),
    gameId: z.literal(gameId),
    steps: z.array(stepSchema).min(1),
    practiceMoves: z.array(z.array(z.object({ move: moveSchema, elapsedMs: z.number().int().min(0) }))),
  });
  const directory = new URL(`${gameId}/`, CHALLENGES_DIR);
  const challenges = readdirSync(directory)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => challengeSchema.parse(JSON.parse(readFileSync(new URL(file, directory), "utf8"))));
  if (challenges.length === 0) throw new Error(`No challenges found for ${gameId}`);
  return challenges;
}

export function listChallenges(gameId: GameId): Challenge[] {
  return challengesByGame.get(gameId)!;
}

export function findChallenge(gameId: GameId, challengeId: string): Challenge | null {
  return listChallenges(gameId).find((challenge) => challenge.challengeId === challengeId) ?? null;
}

/** Everyone in India gets the same challenge on the same day. */
export function getDailyChallenge(gameId: GameId, nowMs: number): Challenge {
  const challenges = listChallenges(gameId);
  return challenges[countIndiaDaysSinceEpoch(nowMs) % challenges.length]!;
}

/** Prefers a challenge none of these players has heard, and keeps today's daily one unspoiled. */
export function chooseDuelChallenge(gameId: GameId, playedChallengeIds: Set<string>, nowMs: number): Challenge {
  const daily = getDailyChallenge(gameId, nowMs);
  const all = listChallenges(gameId);
  const notDaily = all.filter((challenge) => challenge !== daily);
  const fresh = notDaily.filter((challenge) => !playedChallengeIds.has(challenge.challengeId));
  const candidates = [fresh, notDaily, all].find((group) => group.length > 0)!;
  return candidates[Math.floor(Math.random() * candidates.length)]!;
}
