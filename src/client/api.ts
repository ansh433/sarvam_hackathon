import type { GameId } from "../games/game.ts";
import type { PlayerFace } from "../protocol/faces.ts";
import type { PlayerProfile, PublicPlayer, RankingRow, SharedRun } from "../protocol/messages.ts";

export async function createPlayer(name: string, face: PlayerFace): Promise<{ player: PublicPlayer; token: string }> {
  return fetchJson("/api/players", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, face }),
  });
}

export function fetchMyProfile(token: string): Promise<PlayerProfile> {
  return fetchJson("/api/players/me", { headers: { authorization: `Bearer ${token}` } });
}

export function fetchRankings(gameId: GameId): Promise<{ today: RankingRow[]; duels: RankingRow[] }> {
  return fetchJson(`/api/games/${gameId}/rankings`);
}

export async function fetchSharedRun(runId: string): Promise<SharedRun | null> {
  const response = await fetch(`/api/runs/${runId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Loading a run answered ${response.status}`);
  return response.json();
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}
