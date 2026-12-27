import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PublicPlayer } from "../../../protocol/messages.ts";
import { findPlayerByTokenHash, insertPlayer } from "./players.repository.ts";
import type { CreatePlayerInput } from "./players.schemas.ts";

/** Players have no password. The phone keeps this token, and we keep only its hash. */
export async function createPlayer(input: CreatePlayerInput): Promise<{ player: PublicPlayer; token: string }> {
  const token = randomBytes(32).toString("base64url");
  const player = { playerId: randomUUID(), ...input };
  await insertPlayer(player, hashToken(token));
  return { player, token };
}

export function findPlayerByToken(token: string): Promise<PublicPlayer | null> {
  return findPlayerByTokenHash(hashToken(token));
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
