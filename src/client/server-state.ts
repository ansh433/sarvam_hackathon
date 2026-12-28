import type { GameId } from "../games/game.ts";
import type {
  FinishedMatch,
  FinishedStep,
  MatchView,
  PlayingStep,
  PublicPlayer,
  ServerMessage,
} from "../protocol/messages.ts";

export type Lobby =
  | { kind: "queue"; gameId: GameId; recordingAtMs: number }
  | { kind: "room"; gameId: GameId; roomCode: string }
  | { kind: "waiting_for_host"; host: PublicPlayer };

export type MatchState = {
  match: MatchView;
  step: PlayingStep | null;
  /** The answer to the current step, once it's over. */
  finishedStep: FinishedStep | null;
  totalsByPlayer: Record<string, number>;
  movedPlayerIds: string[];
  leftPlayerIds: string[];
  result: FinishedMatch | null;
};

export type Notice = "room_unavailable" | "run_unavailable" | "match_not_saved" | "microphone_blocked";

export type ServerState = {
  isConnected: boolean;
  player: PublicPlayer | null;
  lobby: Lobby | null;
  matchState: MatchState | null;
  notice: Notice | null;
};

export const INITIAL_SERVER_STATE: ServerState = {
  isConnected: false,
  player: null,
  lobby: null,
  matchState: null,
  notice: null,
};

export type ServerStateEvent =
  | ServerMessage
  | { type: "disconnected" }
  | { type: "left_lobby" }
  | { type: "left_match" }
  | { type: "microphone_blocked" }
  | { type: "notice_dismissed" };

export function reduceServerState(state: ServerState, event: ServerStateEvent): ServerState {
  switch (event.type) {
    case "signed_in":
      return { ...state, isConnected: true, player: event.player };
    case "sign_in_failed":
      return { ...INITIAL_SERVER_STATE, isConnected: true };
    case "disconnected":
      return { ...state, isConnected: false };
    case "queue_joined":
      return { ...state, lobby: { kind: "queue", gameId: event.gameId, recordingAtMs: event.recordingAtMs } };
    case "room_opened":
      return { ...state, lobby: { kind: "room", gameId: event.gameId, roomCode: event.roomCode } };
    case "waiting_for_host":
      return { ...state, lobby: { kind: "waiting_for_host", host: event.host } };
    case "room_unavailable":
    case "run_unavailable":
      return { ...state, lobby: null, notice: event.type };
    case "microphone_blocked":
      return { ...state, notice: event.type };
    case "match_not_saved":
      return { ...state, matchState: null, notice: event.type };
    case "left_lobby":
      return { ...state, lobby: null };
    case "left_match":
      return { ...state, matchState: null };
    case "notice_dismissed":
      return { ...state, notice: null };
    case "match_found":
      return {
        ...state,
        lobby: null,
        notice: null,
        matchState: {
          match: event.match,
          step: null,
          finishedStep: null,
          totalsByPlayer: {},
          movedPlayerIds: [],
          leftPlayerIds: [],
          result: null,
        },
      };
    case "clock":
      return state;
    case "step_started":
      return updateMatch(state, event.matchId, () => ({ step: event.step, finishedStep: null, movedPlayerIds: [] }));
    case "player_moved":
      return updateMatch(state, event.matchId, ({ movedPlayerIds }) => ({
        movedPlayerIds: [...movedPlayerIds, event.playerId],
      }));
    case "step_finished":
      return updateMatch(state, event.matchId, () => ({
        finishedStep: event.finished,
        totalsByPlayer: Object.fromEntries(
          event.finished.results.map(({ playerId, totalPoints }) => [playerId, totalPoints]),
        ),
      }));
    case "player_left":
      return updateMatch(state, event.matchId, ({ leftPlayerIds }) => ({
        leftPlayerIds: [...leftPlayerIds, event.playerId],
      }));
    case "match_finished":
      return updateMatch(state, event.matchId, () => ({ result: event.finished }));
    default: {
      const unhandled: never = event;
      throw new Error(`Unhandled event: ${JSON.stringify(unhandled)}`);
    }
  }
}

/** Messages about a match the player already left are ignored. */
function updateMatch(
  state: ServerState,
  matchId: string,
  getChanges: (matchState: MatchState) => Partial<MatchState>,
): ServerState {
  if (state.matchState?.match.matchId !== matchId) return state;
  return { ...state, matchState: { ...state.matchState, ...getChanges(state.matchState) } };
}
