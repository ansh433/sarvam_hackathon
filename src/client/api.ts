import type { GameId } from "../games/game.ts";
import type { PlayerFace } from "../protocol/faces.ts";
import type { PlayerProfile, PublicPlayer, RankingRow, SharedRun } from "../protocol/messages.ts";
import { loadToken } from "./player-storage.ts";

export async function createPlayer(name: string, face: PlayerFace): Promise<{ player: PublicPlayer; token: string }> {
  return fetchJson("/api/players", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, face }),
  });
}

export function fetchMyProfile(token: string): Promise<PlayerProfile> {
  return fetchJson("/api/players/me", { headers: authorize(token) });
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

/**
 * A recording, or the same thing typed. Sent again if the connection drops, because a run can't
 * be spoken twice. The server counts it once.
 */
export async function sendSpeech(
  matchId: string,
  stepIndex: number,
  speech: Int16Array<ArrayBuffer> | string,
): Promise<void> {
  const RETRY_AFTER_MS = [500, 1_500];
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`/api/matches/${matchId}/steps/${stepIndex}/speech`, {
      method: "POST",
      headers: {
        ...authorize(loadToken() ?? ""),
        "content-type": typeof speech === "string" ? "text/plain" : "application/octet-stream",
      },
      body: speech,
    }).catch(() => null);
    if (response?.ok) return;
    const retryAfterMs = RETRY_AFTER_MS[attempt];
    const isWorthRetrying = !response || response.status >= 500;
    if (!isWorthRetrying || retryAfterMs === undefined) throw new Error("The speech didn't reach the server");
    await new Promise((done) => setTimeout(done, retryAfterMs));
  }
}

export const getShareCardUrl = (runId: string, shape: "link" | "story") => `/r/${runId}/card.png?shape=${shape}`;

export const getRecordingUrl = (runId: string) => `/api/runs/${runId}/recording`;

export async function uploadRecording(runId: string, recording: Blob): Promise<void> {
  await changeRecording(runId, { method: "PUT", body: recording, headers: { "content-type": recording.type } });
}

export async function deleteRecording(runId: string): Promise<void> {
  await changeRecording(runId, { method: "DELETE" });
}

async function changeRecording(
  runId: string,
  init: { method: string; body?: Blob; headers?: Record<string, string> },
): Promise<void> {
  const response = await fetch(getRecordingUrl(runId), {
    ...init,
    headers: { ...init.headers, ...authorize(loadToken() ?? "") },
  });
  if (!response.ok) throw new Error(`Changing a recording answered ${response.status}`);
}

const authorize = (token: string) => ({ authorization: `Bearer ${token}` });

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}
