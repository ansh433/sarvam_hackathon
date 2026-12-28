import { useCallback, useEffect, useReducer, useRef } from "react";
import { preloadClips } from "../design/sound.ts";
import type { PhoneMessage } from "../modules/matches/matches.schemas.ts";
import type { ServerMessage } from "../protocol/messages.ts";
import { clearToken } from "./player-storage.ts";
import { forgetClockReplies, noteClockReply } from "./server-clock.ts";
import { INITIAL_SERVER_STATE, reduceServerState, type ServerState, type ServerStateEvent } from "./server-state.ts";

const FIRST_RETRY_MS = 500;
const LONGEST_RETRY_MS = 8_000;
const CLOCK_CHECKS = 5;
const PLAYING_IN_ANOTHER_TAB = 4001;

type SubmitMove = Extract<PhoneMessage, { type: "submit_move" }>;

export type GameServer = {
  state: ServerState;
  dispatch: (event: ServerStateEvent) => void;
  /** Kept and sent after signing in when the connection is down. */
  send: (message: PhoneMessage) => void;
};

/** One connection for the whole visit. It reconnects by itself and picks up a running match. */
export function useGameServer(token: string | null): GameServer {
  const [state, dispatch] = useReducer(reduceServerState, INITIAL_SERVER_STATE);
  const socketRef = useRef<WebSocket | null>(null);
  const isSignedInRef = useRef(false);
  const waitingMessagesRef = useRef<PhoneMessage[]>([]);
  const unconfirmedMoveRef = useRef<SubmitMove | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const send = useCallback((message: PhoneMessage) => {
    if (message.type === "submit_move") unconfirmedMoveRef.current = message;
    if (isSignedInRef.current && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    } else if (message.type !== "submit_move") {
      waitingMessagesRef.current.push(message);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    let retryMs = FIRST_RETRY_MS;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let isStopped = false;

    function connect() {
      const socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws`);
      socketRef.current = socket;
      const sendNow = (message: PhoneMessage) => socket.send(JSON.stringify(message));

      socket.onopen = () => {
        retryMs = FIRST_RETRY_MS;
        forgetClockReplies();
        for (let i = 0; i < CLOCK_CHECKS; i++) sendNow({ type: "check_clock", sentAtMs: Date.now() });
        sendNow({ type: "sign_in", token: token! });
      };
      socket.onmessage = ({ data }) => {
        const message: ServerMessage = JSON.parse(data);
        if (message.type === "clock") noteClockReply(message.sentAtMs, message.serverNowMs);
        if (message.type === "sign_in_failed") clearToken();
        if (message.type === "match_found") preloadClips(message.match.clips);
        if (message.type === "player_moved" && message.playerId === stateRef.current.player?.playerId) {
          unconfirmedMoveRef.current = null;
        }
        if (message.type === "step_finished") unconfirmedMoveRef.current = null;
        if (message.type === "signed_in") resumeAfterSignIn(sendNow);
        dispatch(message);
      };
      socket.onclose = ({ code }) => {
        isSignedInRef.current = false;
        dispatch({ type: "disconnected" });
        if (isStopped || code === PLAYING_IN_ANOTHER_TAB) return;
        retryTimer = setTimeout(connect, retryMs);
        retryMs = Math.min(retryMs * 2, LONGEST_RETRY_MS);
      };
    }

    function resumeAfterSignIn(sendNow: (message: PhoneMessage) => void) {
      isSignedInRef.current = true;
      const { lobby } = stateRef.current;
      const waiting = waitingMessagesRef.current;
      waitingMessagesRef.current = [];
      // The server forgets who was queueing when they disconnect, so ask again.
      if (lobby?.kind === "queue" && waiting.length === 0) sendNow({ type: "join_queue", gameId: lobby.gameId });
      waiting.forEach(sendNow);
      if (unconfirmedMoveRef.current) sendNow(unconfirmedMoveRef.current);
    }

    function reconnectWhenVisible() {
      if (document.visibilityState !== "visible" || socketRef.current?.readyState !== WebSocket.CLOSED) return;
      clearTimeout(retryTimer);
      connect();
    }

    connect();
    document.addEventListener("visibilitychange", reconnectWhenVisible);
    return () => {
      isStopped = true;
      clearTimeout(retryTimer);
      document.removeEventListener("visibilitychange", reconnectWhenVisible);
      socketRef.current?.close();
    };
  }, [token]);

  return { state, dispatch, send };
}
