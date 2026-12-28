import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { type Listening, startListening } from "../../client/microphone.ts";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { MIC_ART, STAGE_ART } from "../../design/art/stage.ts";
import { Bust, Drawing, Scene } from "../../design/Drawing.tsx";
import type { SeatView } from "../../protocol/messages.ts";
import type { BoardProps } from "../boards.ts";
import { measureLevel } from "../speech.ts";
import type { RukoAnswer, RukoMove, RukoTopicView } from "./ruko-mat.types.ts";
import { pickSpeakingTip } from "./speaking-tip.ts";
import { areWordsChecked } from "./surprise-words.ts";
import { followTalk, OPENING_LIMIT_MS, PAUSE_LIMIT_MS, type Talk, WORD_DROPS_AT_MS } from "./talk.ts";

/** Shorter gaps are just breathing, so the warning would flicker. */
const WARN_AFTER_MS = 600;

export function RukoMatBoard(props: BoardProps<RukoTopicView, never, RukoAnswer>) {
  const { stepView, results, seats, myPlayerId, canMove, onSpeak } = props;
  const { talk, isMicrophoneBlocked } = useTalk(canMove, onSpeak);
  const me = seats.find((seat) => seat.playerId === myPlayerId)!;
  const liveRival = seats.find((seat) => seat.kind === "live" && seat.playerId !== myPlayerId);
  const talkedForMs = talk.hasStarted ? talk.spokeMs + (talk.isOver ? 0 : talk.pauseMs) : 0;
  const isOver = talk.isOver || !canMove;
  const isTalking = talk.hasStarted && !talk.isOver && talk.pauseMs < WARN_AFTER_MS;

  return (
    <div className="ruko-board">
      <motion.div
        className="hoarding"
        initial={{ y: -160, rotate: -4 }}
        animate={{ y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 190, damping: 13 }}
      >
        <h2>{stepView.topic}</h2>
        <p>{stepView.topicHindi}</p>
      </motion.div>

      {results.length > 0 ? (
        <Comparison results={results} seats={seats} myPlayerId={myPlayerId} words={stepView.words} />
      ) : (
        <>
          <ul className="word-tags" aria-label="Surprise words" aria-live="polite">
            {stepView.words.map((word, i) => (
              <WordTag key={word} word={word} hasDropped={talkedForMs >= WORD_DROPS_AT_MS[i]!} />
            ))}
          </ul>
          <div className="ruko-stage">
            <Scene art={STAGE_ART} />
            <strong
              className="painted talk-clock"
              role="timer"
              aria-label={`${Math.floor(talkedForMs / 1000)} seconds`}
            >
              {Math.floor(talkedForMs / 1000)}
            </strong>
            <motion.div
              className="speaker"
              animate={isTalking ? { rotate: [-2, 2, -2] } : { rotate: 0 }}
              transition={{ repeat: isTalking ? Infinity : 0, duration: 0.9 }}
            >
              <Bust
                look={PLAYER_LOOKS[me.face]}
                isTalking={isTalking}
                mood={talk.hasStarted && !isTalking && !isOver ? "upset" : "happy"}
              />
            </motion.div>
            <Drawing className="stage-mic" viewBox="0 0 100 180" art={MIC_ART} />
          </div>
          <SilenceFuse talk={talk} canMove={canMove} isMicrophoneBlocked={isMicrophoneBlocked} liveRival={liveRival} />
        </>
      )}
    </div>
  );
}

const NOTHING_SAID = followTalk([]);

/** Listens from the start of the step until the run ends, then hands the recording over once. */
function useTalk(canMove: boolean, onSpeak: BoardProps<unknown, never, unknown>["onSpeak"]) {
  const [talk, setTalk] = useState<Talk>(NOTHING_SAID);
  const [isMicrophoneBlocked, setIsMicrophoneBlocked] = useState(false);
  const onSpeakRef = useRef(onSpeak);
  onSpeakRef.current = onSpeak;

  useEffect(() => {
    if (!canMove) return;
    let listening: Listening | null = null;
    let hasEnded = false;
    const levels: number[] = [];

    const end = async () => {
      hasEnded = true;
      const run = await listening?.stop();
      if (run) onSpeakRef.current(run);
    };
    startListening((frame) => {
      if (hasEnded) return;
      levels.push(measureLevel(frame));
      const latest = followTalk(levels);
      setTalk(latest);
      if (latest.isOver) void end();
    }).then(
      (started) => {
        listening = started;
        if (hasEnded) void started.stop();
      },
      () => {
        setIsMicrophoneBlocked(true);
        onSpeakRef.current({ samples: new Int16Array(), recording: null });
      },
    );
    return () => {
      if (!hasEnded) void listening?.stop();
      hasEnded = true;
    };
  }, [canMove]);

  return { talk, isMicrophoneBlocked };
}

function WordTag({ word, hasDropped }: { word: string; hasDropped: boolean }) {
  return (
    <li className={hasDropped ? "dropped" : ""}>
      <motion.span
        key={hasDropped ? "word" : "hidden"}
        initial={hasDropped ? { y: -90, rotate: -20 } : false}
        animate={{ y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 9 }}
      >
        {hasDropped ? word : "?"}
      </motion.span>
    </li>
  );
}

type SilenceFuseProps = { talk: Talk; canMove: boolean; isMicrophoneBlocked: boolean; liveRival: SeatView | undefined };

/** Burns down while the player is silent and refills the moment they speak. */
function SilenceFuse({ talk, canMove, isMicrophoneBlocked, liveRival }: SilenceFuseProps) {
  const limitMs = talk.hasStarted ? PAUSE_LIMIT_MS : OPENING_LIMIT_MS;
  const remaining = Math.max(0, 1 - talk.pauseMs / limitMs);
  const isWarning = talk.hasStarted && !talk.isOver && talk.pauseMs >= WARN_AFTER_MS;

  const words = isMicrophoneBlocked
    ? "Your microphone is blocked"
    : talk.isOver || !canMove
      ? talk.didFinish
        ? "A full minute! Listening back"
        : "Time to listen back"
      : isWarning
        ? "रुको मत!"
        : talk.hasStarted
          ? "Keep going"
          : "Start talking!";

  return (
    <motion.div
      className={`fuse ${isWarning ? "warning" : ""}`}
      animate={isWarning ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.b
          key={words}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {words}
        </motion.b>
      </AnimatePresence>
      <div className="fuse-bar" aria-hidden="true">
        <i style={{ transform: `scaleX(${talk.isOver ? 0 : remaining})` }} />
      </div>
      <small>
        {isMicrophoneBlocked
          ? "Allow it in your browser's settings for this site."
          : talk.isOver && liveRival
            ? `${liveRival.name} may still be talking.`
            : "Two seconds of silence and you're out."}
      </small>
    </motion.div>
  );
}

type ComparisonProps = {
  results: BoardProps<unknown, never, unknown>["results"];
  seats: SeatView[];
  myPlayerId: string;
  words: string[];
};

function Comparison({ results, seats, myPlayerId, words }: ComparisonProps) {
  // Only this game's own server code makes these moves.
  const runs = results.map(({ playerId, lastMove }) => ({
    seat: seats.find((seat) => seat.playerId === playerId)!,
    move: lastMove as RukoMove | null,
  }));
  const myMove = runs.find(({ seat }) => seat.playerId === myPlayerId)?.move;
  const doWordsCount = areWordsChecked(runs.map(({ move }) => move));
  const isDailyLimitReached = runs.some(({ move }) => move?.isDailyLimitReached);

  return (
    <div className="talk-results">
      <div className="talk-cards">
        {runs.map(({ seat, move }, i) => (
          <motion.section
            key={seat.playerId}
            initial={{ y: 120, rotate: i ? 6 : -6 }}
            animate={{ y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 210, damping: 15, delay: i * 0.1 }}
          >
            <div className="stamp">
              <Bust
                look={PLAYER_LOOKS[seat.face]}
                mood={move?.didFinish || (move?.spokeMs ?? 0) > 0 ? "happy" : "upset"}
              />
            </div>
            <h3>{seat.playerId === myPlayerId ? "You" : seat.name}</h3>
            <b className="painted">{formatSeconds(move?.spokeMs ?? 0)}</b>
            <dl>
              <dt>Longest pause</dt>
              <dd>{move && move.spokeMs > 0 ? formatSeconds(move.longestPauseMs) : "–"}</dd>
              <dt>Words a minute</dt>
              <dd>{move?.wordsPerMinute ?? "–"}</dd>
            </dl>
            {doWordsCount && (
              <ul>
                {words.map((word) => (
                  <li key={word} className={move?.wordsUsed?.includes(word) ? "used" : ""}>
                    {word}
                  </li>
                ))}
              </ul>
            )}
          </motion.section>
        ))}
      </div>
      {!doWordsCount && (
        <p className="words-unchecked">
          {isDailyLimitReached
            ? "Today's word checks are used up, so only seconds count. They're back after midnight."
            : "We couldn't check the surprise words this time, so only seconds count."}
        </p>
      )}
      {myMove && (
        <motion.p
          className="speaking-tip"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring", stiffness: 260, damping: 15 }}
        >
          {pickSpeakingTip(myMove)}
        </motion.p>
      )}
    </div>
  );
}

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
