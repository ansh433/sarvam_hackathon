import type { GameId } from "../../games/game.ts";
import type { PublicPlayer } from "../../protocol/messages.ts";
import { keepOnServer } from "../../shared/keep-on-server.ts";

/** The only file that holds who is waiting. With more than one server this becomes a Redis list per game. */
const waitingByGame = keepOnServer("waiting-queue", () => new Map<GameId, PublicPlayer[]>());

/** Takes out whoever has waited longest, or returns null when nobody else is waiting. */
export function takeLongestWaiting(gameId: GameId, exceptPlayerId: string): PublicPlayer | null {
  const waiting = waitingByGame.get(gameId) ?? [];
  const rival = waiting.find((player) => player.playerId !== exceptPlayerId);
  if (rival) removeFromQueues(rival.playerId);
  return rival ?? null;
}

export function addToQueue(gameId: GameId, player: PublicPlayer): void {
  removeFromQueues(player.playerId);
  waitingByGame.set(gameId, [...(waitingByGame.get(gameId) ?? []), player]);
}

/** Returns whether the player was still waiting. */
export function removeFromQueues(playerId: string): boolean {
  let wasWaiting = false;
  for (const [gameId, waiting] of waitingByGame) {
    const others = waiting.filter((player) => player.playerId !== playerId);
    if (others.length < waiting.length) wasWaiting = true;
    waitingByGame.set(gameId, others);
  }
  return wasWaiting;
}
