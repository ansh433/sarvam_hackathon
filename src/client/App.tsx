"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { effects, unlockSound } from "../design/sound.ts";
import type { GameId } from "../games/game.ts";
import { GAME_DETAILS } from "../games/game-details.ts";
import { askForMicrophone, closeMicrophone } from "./microphone.ts";
import { openPage, takeRoomLink, useOpenPage } from "./page-address.ts";
import { loadToken, saveToken } from "./player-storage.ts";
import { DareScreen } from "./screens/DareScreen.tsx";
import { GameSheet, type WayToPlay } from "./screens/GameSheet.tsx";
import { HomeScreen } from "./screens/HomeScreen.tsx";
import { JoinScreen } from "./screens/JoinScreen.tsx";
import { MatchScreen } from "./screens/MatchScreen.tsx";
import { ProfileScreen } from "./screens/ProfileScreen.tsx";
import { RankingsScreen } from "./screens/RankingsScreen.tsx";
import { ResultScreen } from "./screens/ResultScreen.tsx";
import { WaitingScreen } from "./screens/WaitingScreen.tsx";
import type { Notice } from "./server-state.ts";
import { useGameServer } from "./use-game-server.ts";

/** What the player asked for. Remembered while someone new picks a name. */
type PlayRequest =
  | { kind: "game"; gameId: GameId; way: WayToPlay }
  | { kind: "dare"; runId: string; gameId: GameId }
  /** Links made by hand may not name the game. */
  | { kind: "room"; roomCode: string; gameId: GameId | null };

const NOTICE_TEXT: Record<Notice, string> = {
  room_unavailable: "That duel link has expired. Ask your friend for a new one, or start your own.",
  run_unavailable: "That dare isn't available any more. Try today's round instead.",
  microphone_blocked: "This game needs your microphone. Allow it for this site, then try again.",
  match_not_saved: "Something broke on our side and that match wasn't saved. Sorry!",
};

export function App() {
  const page = useOpenPage();
  const [token, setToken] = useState<string | null>(null);
  const [requestBeforeJoining, setRequestBeforeJoining] = useState<PlayRequest | null>(null);
  const { state, dispatch, send } = useGameServer(token);
  const { player, lobby, matchState, notice } = state;

  // Only the browser knows who is playing and which room link was opened, so both wait until the page is up.
  useEffect(() => {
    setToken(loadToken());
    const roomLink = takeRoomLink();
    if (roomLink) setRequestBeforeJoining({ kind: "room", ...roomLink });
    addEventListener("pointerdown", unlockSound);
    return () => removeEventListener("pointerdown", unlockSound);
  }, []);

  const sendPlayRequest = useCallback(
    (request: PlayRequest) => {
      switch (request.kind) {
        case "dare":
          return send({ type: "accept_dare", runId: request.runId });
        case "room":
          return send({ type: "join_room", roomCode: request.roomCode });
        case "game": {
          const messageType = { daily: "play_daily", stranger: "join_queue", friend: "open_room" } as const;
          return send({ type: messageType[request.way], gameId: request.gameId });
        }
        default: {
          const unhandled: never = request;
          throw new Error(`Unhandled request: ${JSON.stringify(unhandled)}`);
        }
      }
    },
    [send],
  );

  const startRequest = useCallback(
    async (request: PlayRequest) => {
      const microphone = request.gameId === null ? "unused" : GAME_DETAILS[request.gameId].microphone;
      const isBlocked = microphone !== "unused" && !(await askForMicrophone());
      if (isBlocked && microphone === "required") dispatch({ type: "microphone_blocked" });
      else sendPlayRequest(request);
    },
    [dispatch, sendPlayRequest],
  );

  // A returning player who opens a room link goes straight in.
  useEffect(() => {
    if (!token || !requestBeforeJoining) return;
    setRequestBeforeJoining(null);
    void startRequest(requestBeforeJoining);
  }, [token, requestBeforeJoining, startRequest]);

  const queueGameId = lobby?.kind === "queue" ? lobby.gameId : null;
  const playRecording = useCallback(() => {
    if (queueGameId) send({ type: "play_recording", gameId: queueGameId });
  }, [queueGameId, send]);

  function play(request: PlayRequest) {
    effects.tap();
    if (token) void startRequest(request);
    else setRequestBeforeJoining(request);
  }

  function leaveMatch() {
    if (matchState && !matchState.result) send({ type: "leave_match", matchId: matchState.match.matchId });
    dispatch({ type: "left_match" });
    openPage({ name: "home" });
  }

  const { key, screen } = chooseScreen();
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence initial={false}>
        <ScreenWipe key={key}>{screen}</ScreenWipe>
      </AnimatePresence>
      <AnimatePresence>
        {notice && (
          <motion.button
            type="button"
            role="alert"
            className="notice"
            onClick={() => dispatch({ type: "notice_dismissed" })}
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 160 }}
          >
            {NOTICE_TEXT[notice]}
            <b>OK</b>
          </motion.button>
        )}
      </AnimatePresence>
    </MotionConfig>
  );

  function chooseScreen(): { key: string; screen: ReactNode } {
    if (requestBeforeJoining && !token) {
      return {
        key: "join",
        screen: (
          <JoinScreen
            onClose={() => setRequestBeforeJoining(null)}
            onJoined={(newToken) => {
              saveToken(newToken);
              setToken(newToken);
            }}
          />
        ),
      };
    }

    if (matchState?.result && player) {
      const { match, result } = matchState;
      return {
        key: `result-${match.matchId}`,
        screen: (
          <ResultScreen
            match={match}
            result={result}
            myPlayerId={player.playerId}
            onClose={leaveMatch}
            onOpenRankings={() => {
              dispatch({ type: "left_match" });
              openPage({ name: "rankings", gameId: match.gameId });
            }}
            onPlayAgain={() => {
              dispatch({ type: "left_match" });
              openPage({ name: "game", gameId: match.gameId });
            }}
          />
        ),
      };
    }

    if (matchState && player) {
      return {
        key: `match-${matchState.match.matchId}`,
        screen: (
          <MatchScreen
            matchState={matchState}
            myPlayerId={player.playerId}
            isConnected={state.isConnected}
            send={send}
            onLeave={leaveMatch}
          />
        ),
      };
    }

    if (lobby && player) {
      return {
        key: "waiting",
        screen: (
          <WaitingScreen
            lobby={lobby}
            me={player}
            onPlayRecording={playRecording}
            onCancel={() => {
              send({ type: "leave_queue" });
              closeMicrophone();
              dispatch({ type: "left_lobby" });
            }}
          />
        ),
      };
    }

    switch (page.name) {
      case "room":
      case "home":
        return {
          key: "home",
          screen: (
            <HomeScreen
              player={player}
              onChooseGame={(gameId) => openPage({ name: "game", gameId })}
              onOpenRankings={(gameId) => openPage({ name: "rankings", gameId })}
              onOpenProfile={() => openPage({ name: "profile" })}
            />
          ),
        };
      case "game":
        return {
          key: `game-${page.gameId}`,
          screen: (
            <GameSheet
              gameId={page.gameId}
              onClose={() => openPage({ name: "home" })}
              onPlay={(way) => play({ kind: "game", gameId: page.gameId, way })}
            />
          ),
        };
      case "dare":
        return {
          key: "dare",
          screen: (
            <DareScreen
              runId={page.runId}
              onAccept={(gameId) => play({ kind: "dare", runId: page.runId, gameId })}
              onClose={() => openPage({ name: "home" })}
            />
          ),
        };
      case "rankings":
        return {
          key: `rankings-${page.gameId}`,
          screen: (
            <RankingsScreen
              gameId={page.gameId}
              myPlayerId={player?.playerId ?? null}
              onPlay={() => openPage({ name: "game", gameId: page.gameId })}
              onClose={() => openPage({ name: "home" })}
            />
          ),
        };
      case "profile":
        return {
          key: "profile",
          screen: <ProfileScreen token={token ?? ""} onClose={() => openPage({ name: "home" })} />,
        };
      default: {
        const unhandled: never = page;
        throw new Error(`Unhandled page: ${JSON.stringify(unhandled)}`);
      }
    }
  }
}

/** Each new screen opens as a growing circle from where the player last tapped. */
function ScreenWipe({ children }: { children: ReactNode }) {
  const [origin] = useState(() => (lastTap ? `${lastTap.x}px ${lastTap.y}px` : "50% 50%"));
  return (
    <motion.div
      className="wipe"
      initial={{ clipPath: `circle(0px at ${origin})` }}
      animate={{ clipPath: `circle(150vmax at ${origin})`, transitionEnd: { clipPath: "none" } }}
      exit={{ opacity: 1, transition: { duration: 0.45 } }}
      transition={{ duration: 0.45, ease: [0.3, 0, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

let lastTap: { x: number; y: number } | null = null;
if (typeof window !== "undefined") {
  addEventListener("pointerdown", ({ clientX, clientY }) => (lastTap = { x: clientX, y: clientY }), { capture: true });
}
