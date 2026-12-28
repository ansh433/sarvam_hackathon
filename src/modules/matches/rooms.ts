import { randomInt } from "node:crypto";
import type { GameId } from "../../games/game.ts";
import type { PublicPlayer } from "../../protocol/messages.ts";
import { keepOnServer } from "../../shared/keep-on-server.ts";

/** A friend's link to a live duel. The only file that holds open rooms. */
export type Room = {
  roomCode: string;
  gameId: GameId;
  host: PublicPlayer;
  /** Set when the friend arrived while the host was away, usually still in the chat app sending the link. */
  waitingFriend: PublicPlayer | null;
  openedAtMs: number;
};

export const ROOM_CODE_LENGTH = 5;
const ROOM_OPEN_FOR_MS = 30 * 60 * 1000;
/** Leaves out letters and digits that look alike. */
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const roomsByCode = keepOnServer("rooms", () => new Map<string, Room>());

export function openRoom(gameId: GameId, host: PublicPlayer): Room {
  closeExpiredRooms();
  closeRoomsOf(host.playerId);
  let roomCode = createRoomCode();
  while (roomsByCode.has(roomCode)) roomCode = createRoomCode();
  const room: Room = { roomCode, gameId, host, waitingFriend: null, openedAtMs: Date.now() };
  roomsByCode.set(roomCode, room);
  return room;
}

export function findRoom(roomCode: string): Room | null {
  const room = roomsByCode.get(roomCode);
  return room && !isExpired(room) ? room : null;
}

export function findRoomOf(hostPlayerId: string): Room | null {
  return [...roomsByCode.values()].find((room) => room.host.playerId === hostPlayerId && !isExpired(room)) ?? null;
}

export function closeRoom(roomCode: string): void {
  roomsByCode.delete(roomCode);
}

export function closeRoomsOf(playerId: string): void {
  for (const room of roomsByCode.values()) if (room.host.playerId === playerId) roomsByCode.delete(room.roomCode);
}

function closeExpiredRooms(): void {
  for (const room of roomsByCode.values()) if (isExpired(room)) roomsByCode.delete(room.roomCode);
}

const isExpired = (room: Room) => Date.now() - room.openedAtMs > ROOM_OPEN_FOR_MS;

const createRoomCode = () =>
  Array.from({ length: ROOM_CODE_LENGTH }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
