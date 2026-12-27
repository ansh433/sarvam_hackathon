import type { GameId } from "../../../games/game.ts";
import type { PublicPlayer } from "../../../protocol/messages.ts";
import {
  chooseDuelChallenge,
  findChallenge,
  getDailyChallenge,
  type Challenge,
} from "../challenges/challenges.library.ts";
import { findRecordingToRace, findRun, listPlayedChallengeIds } from "../runs/runs.repository.ts";
import { findLiveMatchOf } from "./live-matches.ts";
import { leaveMatch, startMatch, type Rival } from "./matches.service.ts";
import { isPlayerConnected, sendToPlayer } from "./player-connections.ts";
import { closeRoom, closeRoomsOf, findRoom, findRoomOf, openRoom, type Room } from "./rooms.ts";
import { addToQueue, removeFromQueues, takeLongestWaiting } from "./waiting-queue.ts";

/** Nobody waits longer than this. After it, they race a saved run instead. */
const LIVE_RIVAL_WAIT_MS = 8_000;

export async function joinQueue(player: PublicPlayer, gameId: GameId): Promise<void> {
  stopEverythingElse(player.playerId);
  const rival = takeLongestWaiting(gameId, player.playerId);
  if (rival) {
    await startLiveDuel(gameId, rival, player);
    return;
  }

  addToQueue(gameId, player);
  sendToPlayer(player.playerId, {
    type: "queue_joined",
    gameId,
    recordingAtMs: Date.now() + LIVE_RIVAL_WAIT_MS,
  });
  // The phone asks for a recording when the wait is over, so a match never starts on a closed app.
}

export function stopWaiting(playerId: string): void {
  removeFromQueues(playerId);
  closeRoomsOf(playerId);
}

/** Ignored if a live rival arrived while the phone was asking. */
export async function playRecordingInstead(player: PublicPlayer, gameId: GameId): Promise<void> {
  const wasWaiting = removeFromQueues(player.playerId);
  if (!wasWaiting) return;
  const playedIds = await listPlayedChallengeIds(gameId, [player.playerId]);
  const challenge = chooseDuelChallenge(gameId, playedIds, Date.now());
  startMatch({ mode: "recorded", challenge, player, rival: await findRecordedRival(challenge, player.playerId) });
}

export async function playDaily(player: PublicPlayer, gameId: GameId): Promise<void> {
  stopEverythingElse(player.playerId);
  const challenge = getDailyChallenge(gameId, Date.now());
  startMatch({ mode: "daily", challenge, player, rival: await findRecordedRival(challenge, player.playerId) });
}

export async function acceptDare(player: PublicPlayer, runId: string): Promise<void> {
  const run = await findRun(runId);
  const challenge = run && findChallenge(run.gameId, run.challengeId);
  if (!run || !challenge) {
    sendToPlayer(player.playerId, { type: "run_unavailable" });
    return;
  }
  stopEverythingElse(player.playerId);
  startMatch({ mode: "recorded", challenge, player, rival: { kind: "recording", run } });
}

export function openFriendRoom(player: PublicPlayer, gameId: GameId): void {
  stopEverythingElse(player.playerId);
  const { roomCode } = openRoom(gameId, player);
  sendToPlayer(player.playerId, { type: "room_opened", roomCode, gameId });
}

export async function joinFriendRoom(player: PublicPlayer, roomCode: string): Promise<void> {
  const room = findRoom(roomCode);
  if (!room || room.host.playerId === player.playerId) {
    sendToPlayer(player.playerId, { type: "room_unavailable" });
    return;
  }
  stopEverythingElse(player.playerId);
  if (!isPlayerConnected(room.host.playerId)) {
    room.waitingFriend = player;
    sendToPlayer(player.playerId, { type: "waiting_for_host", host: room.host });
    return;
  }
  await startRoomDuel(room, player);
}

/** The host left the app to send the link and has come back. */
export async function returnToOwnRoom(hostPlayerId: string): Promise<void> {
  const room = findRoomOf(hostPlayerId);
  if (!room) return;
  if (room.waitingFriend && isPlayerConnected(room.waitingFriend.playerId)) {
    await startRoomDuel(room, room.waitingFriend);
    return;
  }
  sendToPlayer(hostPlayerId, { type: "room_opened", roomCode: room.roomCode, gameId: room.gameId });
}

async function startRoomDuel(room: Room, friend: PublicPlayer): Promise<void> {
  // Closed before anything is awaited, so a second friend can't start another match with the same host.
  closeRoom(room.roomCode);
  await startLiveDuel(room.gameId, room.host, friend);
}

async function startLiveDuel(gameId: GameId, first: PublicPlayer, second: PublicPlayer): Promise<void> {
  const playedIds = await listPlayedChallengeIds(gameId, [first.playerId, second.playerId]);
  const challenge = chooseDuelChallenge(gameId, playedIds, Date.now());
  startMatch({ mode: "live", challenge, player: first, rival: { kind: "live", player: second } });
}

async function findRecordedRival(challenge: Challenge, playerId: string): Promise<Rival> {
  const run = await findRecordingToRace(challenge.challengeId, playerId);
  return run ? { kind: "recording", run } : { kind: "practice" };
}

function stopEverythingElse(playerId: string): void {
  stopWaiting(playerId);
  const ongoing = findLiveMatchOf(playerId);
  if (ongoing) leaveMatch(playerId, ongoing.matchId);
}
