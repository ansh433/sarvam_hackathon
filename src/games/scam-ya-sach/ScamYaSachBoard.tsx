import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getServerNowMs } from "../../client/server-clock.ts";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { drawMarigold, drawStarburst, PAINT } from "../../design/art/ornament.ts";
import { drawThief, RECEIVER_PATH } from "../../design/art/phone-call.ts";
import { Avatar, Bust, Drawing } from "../../design/Drawing.tsx";
import { effects } from "../../design/sound.ts";
import type { BoardProps } from "../boards.ts";
import type { PhoneCallView, ScamAnswer, ScamMove } from "./scam-ya-sach.types.ts";

const HALO_ART = drawStarburst(0, 0, 98, 20, PAINT.yellow, 0.86) + drawMarigold(0, 0, 74, PAINT.orange);

type ScamBoardProps = BoardProps<PhoneCallView, ScamMove, ScamAnswer>;

export function ScamYaSachBoard(props: ScamBoardProps) {
  const { stepView, answer, isSpeaking, canMove, onMove } = props;
  const [ending, setEnding] = useState<ScamMove["action"] | null>(null);
  const callSeconds = useCallTimer(canMove);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  // Staying on the line is a choice too, so the end of the call is sent like any other move.
  useEffect(() => {
    if (!canMove) return;
    const callEnd = setTimeout(() => {
      setEnding("heard_to_end");
      onMoveRef.current({ action: "heard_to_end" });
    }, stepView.clipMs);
    return () => clearTimeout(callEnd);
  }, [canMove, stepView.clipMs]);

  const isRinging = !canMove && ending === null && answer === null;
  const status = isRinging ? "is calling" : ending === "hung_up" ? "You hung up" : ending ? "The call ended" : null;
  return (
    <div className="scam-board">
      <div className={`caller ${isRinging ? "ringing" : ""}`}>
        <div className="caller-halo">
          <Drawing viewBox="-100 -100 200 200" art={HALO_ART} />
          <motion.div
            key={answer ? "revealed" : "calling"}
            className="caller-face"
            initial={answer ? { rotateY: 90, scale: 1.2 } : { scale: 0 }}
            animate={{ rotateY: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
          >
            {answer?.trick ? (
              <Drawing className="bust" viewBox="0 0 120 132" art={drawThief(PLAYER_LOOKS[stepView.callerFace])} />
            ) : (
              <Bust look={PLAYER_LOOKS[stepView.callerFace]} isTalking={isSpeaking} />
            )}
          </motion.div>
          {answer && (
            <motion.b
              className={`verdict ${answer.trick ? "scam" : "real"}`}
              initial={{ scale: 3, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 1, rotate: -12 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.25 }}
            >
              {answer.trick ? "स्कैम!" : "सच!"}
            </motion.b>
          )}
        </div>
        <h2>{stepView.callerName}</h2>
        {!answer && (
          <p className="call-status" role="status">
            {status ?? `On the line, 0:${String(callSeconds).padStart(2, "0")}`}
          </p>
        )}
      </div>

      {answer ? (
        <CallReview {...props} answer={answer} />
      ) : (
        <div className="call-keys">
          <motion.button
            type="button"
            className="hang-up"
            disabled={!canMove}
            whileTap={{ scale: 0.88 }}
            animate={{ rotate: ending === "hung_up" ? 0 : 135 }}
            onClick={() => {
              effects.slam();
              setEnding("hung_up");
              onMove({ action: "hung_up" });
            }}
            aria-label="Hang up"
          >
            <svg viewBox="0 0 74 74" aria-hidden="true">
              <path d={RECEIVER_PATH} fill="#fff" />
            </svg>
          </motion.button>
          <p>{canMove ? "Hear the trick? Hang up." : isRinging ? "Listen closely" : "Let's see who it was"}</p>
        </div>
      )}
    </div>
  );
}

/** The call as a line, with the trick marked and where each player put the phone down. */
function CallReview({ answer, results, seats }: ScamBoardProps & { answer: ScamAnswer }) {
  const { trick, clipMs, trickName, lesson } = answer;
  const toPercent = (ms: number) => `${Math.min(100, (ms / clipMs) * 100)}%`;
  return (
    <motion.div className="call-review" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <div className="call-line">
        {trick && (
          <i
            className="trick"
            style={{ left: toPercent(trick.startsAtMs), width: toPercent(trick.endsAtMs - trick.startsAtMs) }}
          >
            trick
          </i>
        )}
        {results.map(({ playerId, lastMove, lastMoveAtMs }, i) => {
          const seat = seats.find((candidate) => candidate.playerId === playerId)!;
          const didHangUp = (lastMove as ScamMove | null)?.action === "hung_up";
          const endedAtMs = didHangUp ? (lastMoveAtMs ?? clipMs) : clipMs;
          return (
            <motion.span
              key={playerId}
              className={`ending ${i ? "below" : "above"}`}
              initial={{ left: "0%" }}
              animate={{ left: toPercent(endedAtMs) }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
              title={`${seat.name} ${didHangUp ? "hung up" : "stayed to the end"}`}
            >
              <Avatar face={seat.face} />
            </motion.span>
          );
        })}
      </div>
      <p className="call-lesson">
        <b>{trickName}</b>
        {lesson}
      </p>
    </motion.div>
  );
}

function useCallTimer(isRunning: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!isRunning) return;
    const pickedUpAtMs = getServerNowMs();
    const ticking = setInterval(() => setSeconds(Math.floor((getServerNowMs() - pickedUpAtMs) / 1000)), 250);
    return () => clearInterval(ticking);
  }, [isRunning]);
  return seconds;
}
