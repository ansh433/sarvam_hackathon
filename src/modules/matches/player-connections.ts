import type { WebSocket } from "ws";
import type { ServerMessage } from "../../protocol/messages.ts";
import { keepOnServer } from "../../shared/keep-on-server.ts";

/**
 * The only file that knows which phone belongs to which player. With more than one server,
 * sendToPlayer would publish to Redis when the player is connected to another one.
 */
const socketsByPlayer = keepOnServer("player-connections", () => new Map<string, WebSocket>());

export function connectPlayer(playerId: string, socket: WebSocket): void {
  const previous = socketsByPlayer.get(playerId);
  socketsByPlayer.set(playerId, socket);
  const PLAYING_IN_ANOTHER_TAB = 4001;
  if (previous && previous !== socket) previous.close(PLAYING_IN_ANOTHER_TAB, "playing_in_another_tab");
}

/** Returns false when a newer connection has already replaced this one. */
export function disconnectPlayer(playerId: string, socket: WebSocket): boolean {
  if (socketsByPlayer.get(playerId) !== socket) return false;
  socketsByPlayer.delete(playerId);
  return true;
}

export function isPlayerConnected(playerId: string): boolean {
  return socketsByPlayer.has(playerId);
}

export function sendToPlayer(playerId: string, message: ServerMessage): void {
  socketsByPlayer.get(playerId)?.send(JSON.stringify(message));
}
