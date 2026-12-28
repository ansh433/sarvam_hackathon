import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { GAME_DETAILS } from "../games/game-details.ts";
import { GAME_IDS, type GameId } from "../games/game.ts";
import { askForMicrophone, closeMicrophone } from "./microphone.ts";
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
import { effects, unlockSound } from "./sound.ts";
import { useGameServer } from "./use-game-server.ts";

type Page =
  | { name: "home" }
  | { name: "game"; gameId: GameId }
  | { name: "dare"; runId: string }
  | { name: "rankings"; gameId: GameId }
  | { name: "profile" };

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

/** Shared links open here: /r/<run> is a dare, /room/<code> is a live duel. */
function readOpenedLink(): { page: Page; request: PlayRequest | null } {
  const [, kind, id] = location.pathname.split("/");
  if (kind === "r" && id) return { page: { name: "dare", runId: id }, request: null };
  const linkedGame = new URLSearchParams(location.search).get("game");
  const gameId = GAME_IDS.find((candidate) => candidate === linkedGame) ?? null;
  if (kind === "room" && id) return { page: { name: "home" }, request: { kind: "room", roomCode: id, gameId } };
  return { page: { name: "home" }, request: null };
}

export function App() {
  const [openedLink] = useState(readOpenedLink);
  const [token, setToken] = useState(loadToken);
  const [page, setPage] = useState<Page>(openedLink.page);
  const [requestBeforeJoining, setRequestBeforeJoining] = useState<PlayRequest | null>(openedLink.request);
  const { state, dispatch, send } = useGameServer(token);
  const { player, lobby, matchState, notice } = state;

  useEffect(() => {
    addEventListener("pointerdown", unlockSound);
    // Once read, the link is dropped so a refresh doesn't start the same duel again.
    if (openedLink.request) history.replaceState(null, "", "/");
    return () => removeEventListener("pointerdown", unlockSound);
  }, [openedLink]);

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
      const needsMicrophone = request.gameId !== null && GAME_DETAILS[request.gameId].needsMicrophone;
      if (needsMicrophone && !(await askForMicrophone())) dispatch({ type: "microphone_blocked" });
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

  function openPage(next: Page) {
    if (location.pathname !== "/") history.replaceState(null, "", "/");
    scrollTo(0, 0);
    setPage(next);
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
  const [origin] = useState(() => `${lastTap.x}px ${lastTap.y}px`);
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

const lastTap = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("pointerdown", ({ clientX, clientY }) => Object.assign(lastTap, { x: clientX, y: clientY }), {
  capture: true,
});
