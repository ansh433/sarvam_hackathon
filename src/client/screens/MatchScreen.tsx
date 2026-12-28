import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, CloseButton } from "../../design/Button.tsx";
import { CountUp } from "../../design/CountUp.tsx";
import { popPetalsAt } from "../../design/celebrate.ts";
import { Avatar } from "../../design/Drawing.tsx";
import { effects, playClipAt, stopClip } from "../../design/sound.ts";
import { TrafficLight } from "../../design/TrafficLight.tsx";
import { BOARDS } from "../../games/boards.ts";
import type { PhoneMessage } from "../../modules/matches/matches.schemas.ts";
import type { PlayingStep, SeatView } from "../../protocol/messages.ts";
import { sendSpeech } from "../api.ts";
import { closeMicrophone, type SpokenRun } from "../microphone.ts";
import { keepIfLongest } from "../my-recordings.ts";
import { getServerNowMs } from "../server-clock.ts";
import type { MatchState } from "../server-state.ts";
import { VersusScreen } from "./VersusScreen.tsx";

type MatchScreenProps = {
  matchState: MatchState;
  myPlayerId: string;
  isConnected: boolean;
  send: (message: PhoneMessage) => void;
  onLeave: () => void;
};

export function MatchScreen({ matchState, myPlayerId, isConnected, send, onLeave }: MatchScreenProps) {
  const { match, step, finishedStep } = matchState;
  const me = match.seats.find((seat) => seat.playerId === myPlayerId)!;
  const rival = match.seats.find((seat) => seat.playerId !== myPlayerId)!;
  const hasStarted = useHasStarted(step?.startsAtMs ?? null);
  useEffect(() => closeMicrophone, []);
  const stepIndex = step?.stepIndex ?? finishedStep?.stepIndex;

  if (!step || (step.stepIndex === 0 && !hasStarted)) {
    const NOT_KNOWN_YET_MS = 4_000;
    return (
      <VersusScreen
        match={match}
        me={me}
        rival={rival}
        startsAtMs={step?.startsAtMs ?? getServerNowMs() + NOT_KNOWN_YET_MS}
      />
    );
  }

  return (
    <main className={`screen match ${match.gameId}`}>
      <div className="scoreboard">
        <CloseButton onClick={onLeave} label="Leave the match" />
        <SeatScore matchState={matchState} seat={me} />
        <div className="step-dots" role="img" aria-label={`${step.stepIndex + 1} of ${match.stepCount}`}>
          {Array.from({ length: match.stepCount }, (_, i) => (
            <motion.i
              key={i}
              className={i <= step.stepIndex ? "on" : ""}
              animate={{ scale: i === step.stepIndex ? 1.45 : 1 }}
            />
          ))}
        </div>
        <SeatScore matchState={matchState} seat={rival} isRival />
      </div>
      <PlayedStep
        key={stepIndex}
        matchState={matchState}
        step={step}
        hasStarted={hasStarted}
        myPlayerId={myPlayerId}
        send={send}
      />
      {step.stepIndex === 0 && <GreenLight startedAtMs={step.startsAtMs} />}
      {!isConnected && (
        <p className="connection-lost" role="status">
          Connection dropped. Getting you back in.
        </p>
      )}
    </main>
  );
}

const GREEN_LIGHT_SECONDS = 1.1;

/** Turns green over the first step, then swings out of the way. It never blocks a tap. */
function GreenLight({ startedAtMs }: { startedAtMs: number }) {
  const [isJustStarted] = useState(() => getServerNowMs() - startedAtMs < GREEN_LIGHT_SECONDS * 1000);
  useEffect(() => {
    if (isJustStarted) effects.go();
  }, [isJustStarted]);

  if (!isJustStarted) return null;
  return (
    <motion.div
      className="versus-light going"
      aria-hidden="true"
      initial={{ y: 0, rotate: -13, opacity: 1 }}
      animate={{ y: [0, 0, "-90dvh"], rotate: [-13, -13, 20], opacity: [1, 1, 0] }}
      transition={{ duration: GREEN_LIGHT_SECONDS, times: [0, 0.55, 1], ease: "easeIn" }}
    >
      <TrafficLight light="green">
        <b className="lamp-count">चलो!</b>
      </TrafficLight>
    </motion.div>
  );
}

type PlayedStepProps = {
  matchState: MatchState;
  step: PlayingStep;
  hasStarted: boolean;
  myPlayerId: string;
  send: (message: PhoneMessage) => void;
};

function PlayedStep({ matchState, step, hasStarted, myPlayerId, send }: PlayedStepProps) {
  const { match, finishedStep, movedPlayerIds } = matchState;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [didSpeechFail, setDidSpeechFail] = useState(false);
  const [didVoiceFail, setDidVoiceFail] = useState(false);
  const [hasMoved, setHasMoved] = useState(() => movedPlayerIds.includes(myPlayerId));
  const [isReady, setIsReady] = useState(false);
  const Board = BOARDS[match.gameId];
  const myResult = finishedStep?.results.find((result) => result.playerId === myPlayerId);

  const playVoice = useCallback(
    async (startsAtMs: number) => {
      if (!step.clip) return;
      try {
        await playClipAt(step.clip, startsAtMs, setIsSpeaking);
        setDidVoiceFail(false);
      } catch {
        setDidVoiceFail(true);
      }
    },
    [step.clip],
  );

  async function sendRun({ samples, recording }: SpokenRun) {
    setHasMoved(true);
    if (recording) keepIfLongest({ matchId: match.matchId, recording, sampleCount: samples.length });
    try {
      await sendSpeech(match.matchId, step.stepIndex, samples);
    } catch {
      setDidSpeechFail(true);
    }
  }

  async function sendTyped(text: string) {
    setHasMoved(true);
    try {
      await sendSpeech(match.matchId, step.stepIndex, text);
    } catch {
      setDidSpeechFail(true);
    }
  }

  const hasFinished = finishedStep !== null;
  useEffect(() => {
    if (!hasFinished) void playVoice(step.startsAtMs);
    return stopClip;
  }, [playVoice, step.startsAtMs, hasFinished]);

  useEffect(() => {
    if (!myResult) return;
    if (myResult.score.outcome === "perfect") {
      effects.right();
      popPetalsAt(innerWidth / 2, innerHeight * 0.4);
    } else effects.wrong();
  }, [myResult]);

  return (
    <>
      <TimeBar step={step} isStopped={hasFinished} />
      <Board
        stepView={step.stepView}
        answer={finishedStep?.answer ?? null}
        results={finishedStep?.results ?? []}
        seats={match.seats}
        myPlayerId={myPlayerId}
        isSpeaking={isSpeaking}
        canMove={hasStarted && !hasMoved && !hasFinished}
        onMove={(move) => {
          setHasMoved(true);
          stopClip();
          send({
            type: "submit_move",
            matchId: match.matchId,
            stepIndex: step.stepIndex,
            moveId: crypto.randomUUID(),
            move,
          });
        }}
        onSpeak={(run) => void sendRun(run)}
        onType={(text) => void sendTyped(text)}
        onReplay={() => void playVoice(getServerNowMs())}
      />
      {didVoiceFail && !hasFinished && (
        <p className="connection-lost" role="alert">
          The voice didn't load. Tap "Hear it again".
        </p>
      )}
      {didSpeechFail && !hasFinished && (
        <p className="connection-lost" role="alert">
          Your words didn't reach us, so this one won't count.
        </p>
      )}
      <AnimatePresence>
        {finishedStep && myResult && (
          <motion.div
            className={`step-result ${myResult.score.outcome}`}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%" }}
            transition={{ type: "spring", stiffness: 300, damping: 27 }}
          >
            <motion.strong
              initial={{ scale: 0.3 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 13, delay: 0.14 }}
            >
              +{myResult.score.points}
            </motion.strong>
            <Button
              disabled={isReady}
              onClick={() => {
                effects.tap();
                setIsReady(true);
                send({ type: "ready_for_next", matchId: match.matchId, stepIndex: finishedStep.stepIndex });
              }}
            >
              {isReady ? "Waiting" : step.stepIndex + 1 < match.stepCount ? "Next" : "Who won?"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function SeatScore({
  matchState,
  seat,
  isRival = false,
}: {
  matchState: MatchState;
  seat: SeatView;
  isRival?: boolean;
}) {
  const { totalsByPlayer, movedPlayerIds, leftPlayerIds, finishedStep } = matchState;
  const isDone = movedPlayerIds.includes(seat.playerId) && !finishedStep;
  const hasLeft = leftPlayerIds.includes(seat.playerId);
  const hasAnnouncedRef = useRef(false);

  useEffect(() => {
    if (isRival && isDone && !hasAnnouncedRef.current) effects.rivalDone();
    hasAnnouncedRef.current = isDone;
  }, [isRival, isDone]);

  return (
    <motion.div
      className={`seat-score ${isRival ? "rival" : ""} ${hasLeft ? "gone" : ""}`}
      animate={isDone ? { scale: [1, 1.16, 1] } : { scale: 1 }}
    >
      <Avatar face={seat.face} mood={hasLeft ? "upset" : "happy"} />
      <span>
        {hasLeft ? "left" : isDone ? "done!" : seat.name}
        <b>
          <CountUp value={totalsByPlayer[seat.playerId] ?? 0} />
        </b>
      </span>
    </motion.div>
  );
}

function TimeBar({ step, isStopped }: { step: PlayingStep; isStopped: boolean }) {
  const [{ startsInMs, remainingMs, startFraction }] = useState(() => {
    const nowMs = getServerNowMs();
    const durationMs = step.endsAtMs - step.startsAtMs;
    const remaining = Math.max(0, step.endsAtMs - Math.max(nowMs, step.startsAtMs));
    return {
      startsInMs: Math.max(0, step.startsAtMs - nowMs),
      remainingMs: remaining,
      startFraction: remaining / durationMs,
    };
  });
  return (
    <div className="time-bar">
      <i
        style={{
          ["--from" as string]: startFraction,
          animationDuration: `${remainingMs}ms`,
          animationDelay: `${startsInMs}ms`,
          animationPlayState: isStopped ? "paused" : "running",
        }}
      />
    </div>
  );
}

function useHasStarted(startsAtMs: number | null): boolean {
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  useEffect(() => {
    if (startsAtMs === null) return;
    const start = setTimeout(() => setStartedAtMs(startsAtMs), Math.max(0, startsAtMs - getServerNowMs()));
    return () => clearTimeout(start);
  }, [startsAtMs]);
  return startsAtMs !== null && startedAtMs === startsAtMs;
}
