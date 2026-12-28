import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { type WebSocket, WebSocketServer } from "ws";
import type { PublicPlayer, ServerMessage } from "../../protocol/messages.ts";
import { findPlayerByToken } from "../players/players.service.ts";
import { type PhoneMessage, phoneMessageSchema } from "./matches.schemas.ts";
import { leaveMatch, markReadyForNext, sendOngoingMatch, submitMove } from "./matches.service.ts";
import {
  acceptDare,
  joinFriendRoom,
  joinQueue,
  openFriendRoom,
  playDaily,
  playRecordingInstead,
  returnToOwnRoom,
  stopWaiting,
} from "./matchmaking.service.ts";
import { connectPlayer, disconnectPlayer } from "./player-connections.ts";
import { removeFromQueues } from "./waiting-queue.ts";

const MAX_MESSAGE_BYTES = 16 * 1024;
const PING_EVERY_MS = 25_000;

type AnswerUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer) => Promise<void>;

/** Every other upgrade belongs to Next.js, which uses one to refresh the page while developing. */
export function acceptPhoneConnections(server: Server, answerOtherUpgrade: AnswerUpgrade): void {
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
  server.on("upgrade", (request, socket, head) => {
    if (request.url === "/ws") sockets.handleUpgrade(request, socket, head, listenToPhone);
    else void answerOtherUpgrade(request, socket, head);
  });
}

/** Vercel hands over a `ws` socket too, from src/app/api/live/route.ts. */
export function listenToPhone(socket: WebSocket): void {
  let player: PublicPlayer | null = null;

  // Hosts close quiet connections, and a match can be quiet while someone listens.
  const pinging = setInterval(() => socket.ping(), PING_EVERY_MS);

  socket.on("message", (raw) => {
    const message = parsePhoneMessage(raw.toString());
    if (!message) return;
    void answer(message).catch((error: unknown) => console.error(`Failed on ${message.type}`, error));
  });
  socket.on("close", () => {
    clearInterval(pinging);
    // Matches and rooms stay open: phones drop the connection whenever someone switches apps.
    if (player && disconnectPlayer(player.playerId, socket)) removeFromQueues(player.playerId);
  });
  socket.on("error", (error) => console.error("Socket error", error.message));

  async function answer(message: PhoneMessage): Promise<void> {
    if (message.type === "check_clock") {
      reply({ type: "clock", sentAtMs: message.sentAtMs, serverNowMs: Date.now() });
      return;
    }
    if (message.type === "sign_in") {
      player = await findPlayerByToken(message.token);
      if (!player) {
        reply({ type: "sign_in_failed" });
        return;
      }
      if (socket.readyState !== socket.OPEN) return;
      connectPlayer(player.playerId, socket);
      reply({ type: "signed_in", player });
      sendOngoingMatch(player.playerId);
      await returnToOwnRoom(player.playerId);
      return;
    }
    if (player) await answerPlayer(player, message);
  }

  const reply = (message: ServerMessage) => socket.send(JSON.stringify(message));
}

async function answerPlayer(
  player: PublicPlayer,
  message: Exclude<PhoneMessage, { type: "sign_in" | "check_clock" }>,
): Promise<void> {
  switch (message.type) {
    case "join_queue":
      return joinQueue(player, message.gameId);
    case "leave_queue":
      return stopWaiting(player.playerId);
    case "play_recording":
      return playRecordingInstead(player, message.gameId);
    case "play_daily":
      return playDaily(player, message.gameId);
    case "accept_dare":
      return acceptDare(player, message.runId);
    case "open_room":
      return openFriendRoom(player, message.gameId);
    case "join_room":
      return joinFriendRoom(player, message.roomCode);
    case "submit_move":
      submitMove(player.playerId, message);
      return;
    case "ready_for_next":
      return markReadyForNext(player.playerId, message);
    case "leave_match":
      return leaveMatch(player.playerId, message.matchId);
    default: {
      const unhandled: never = message;
      throw new Error(`Unhandled message: ${JSON.stringify(unhandled)}`);
    }
  }
}

function parsePhoneMessage(raw: string): PhoneMessage | null {
  try {
    return phoneMessageSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null; // Not JSON, so not from our app.
  }
}
