import type { PlayerFace } from "../../../protocol/faces.ts";
import type { PublicPlayer } from "../../../protocol/messages.ts";
import { db } from "../../shared/db.ts";

type PlayerRow = { player_id: string; name: string; face: PlayerFace };

export async function insertPlayer(player: PublicPlayer, tokenHash: string): Promise<void> {
  await db.query("insert into players (player_id, token_hash, name, face) values ($1, $2, $3, $4)", [
    player.playerId,
    tokenHash,
    player.name,
    player.face,
  ]);
}

export async function findPlayerByTokenHash(tokenHash: string): Promise<PublicPlayer | null> {
  const { rows } = await db.query<PlayerRow>("select player_id, name, face from players where token_hash = $1", [
    tokenHash,
  ]);
  const row = rows[0];
  return row ? { playerId: row.player_id, name: row.name, face: row.face } : null;
}
