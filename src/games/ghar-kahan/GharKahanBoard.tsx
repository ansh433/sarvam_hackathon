import { motion } from "motion/react";
import { useState } from "react";
import { MAA_LOOK, PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Button } from "../../design/Button.tsx";
import { Bust } from "../../design/Drawing.tsx";
import { SpeechBubble } from "../../design/SpeechBubble.tsx";
import { effects } from "../../design/sound.ts";
import type { BoardProps } from "../boards.ts";
import { LANGUAGE_NAMES } from "../languages.ts";
import type { GharAnswer, GharCallView, GharMove } from "./ghar-kahan.types.ts";
import { findNearestState, MAP_COLUMNS, MAP_ROWS, STATE_CODES, STATES, type StateCode } from "./state-map.ts";

export function GharKahanBoard(props: BoardProps<GharCallView, GharMove, GharAnswer>) {
  const { answer, results, seats, myPlayerId, isSpeaking, canMove, onMove, onReplay } = props;
  const [selected, setSelected] = useState<StateCode | null>(null);
  const [isPinDropped, setIsPinDropped] = useState(false);

  const myResult = results.find((result) => result.playerId === myPlayerId);
  const isHome = myResult?.score.outcome === "perfect";
  const myGuess = (myResult?.lastMove as GharMove | null | undefined)?.stateCode;
  const home = answer && (myGuess ? findNearestState(answer.homeStates, myGuess) : answer.homeStates[0]!);

  return (
    <div className="ghar-board">
      <div className="maa">
        <motion.span
          className="maa-face"
          animate={isSpeaking ? { rotate: [-2, 2, -2] } : isHome ? { y: [0, -14, 0, -8, 0] } : { rotate: 0 }}
          transition={isSpeaking ? { repeat: Infinity, duration: 0.7 } : { duration: 0.6 }}
        >
          <Bust look={MAA_LOOK} isTalking={isSpeaking} mood={answer && !isHome ? "upset" : "happy"} />
        </motion.span>
        <SpeechBubble isSpeaking={isSpeaking} onReplay={onReplay} answer={answer}>
          Maa is calling
        </SpeechBubble>
      </div>

      <div className="map-area">
        <div className="map" style={{ aspectRatio: `${MAP_COLUMNS}/${MAP_ROWS}` }}>
          {STATE_CODES.map((code) => {
            const { name, column, row } = STATES[code];
            const isHomeState = answer?.homeStates.includes(code) ?? false;
            return (
              <motion.button
                type="button"
                key={code}
                className={`state ${selected === code ? "selected" : ""} ${isHomeState ? "home" : ""}`}
                style={{ gridColumn: column, gridRow: row + 1 }}
                aria-label={name}
                aria-pressed={selected === code}
                disabled={!canMove}
                onClick={() => {
                  effects.tap();
                  setSelected(code);
                }}
                initial={{ scale: 0 }}
                animate={{ scale: isHomeState ? [1, 1.45, 1.18] : selected === code ? 1.16 : 1 }}
                whileTap={{ scale: 0.86 }}
                transition={
                  isHomeState
                    ? { duration: 0.5, delay: 0.35 }
                    : { type: "spring", stiffness: 480, damping: 20, delay: selected ? 0 : (row + column) * 0.022 }
                }
              >
                {code}
              </motion.button>
            );
          })}
          {home && myGuess && home !== myGuess && <JourneyHome from={myGuess} to={home} />}
          {answer &&
            results.map((result, i) => {
              const guess = (result.lastMove as GharMove | null)?.stateCode;
              const seat = seats.find((candidate) => candidate.playerId === result.playerId);
              if (!guess || !seat) return null;
              const { x, y } = getTileCenter(guess);
              const isMine = seat.playerId === myPlayerId;
              return (
                <motion.span
                  key={result.playerId}
                  className={`pin ${isMine ? "mine" : ""}`}
                  // Two pins on one state lean apart so both faces show.
                  style={{ left: `${x + (i === 0 ? -2.6 : 2.6)}%`, top: `${y}%` }}
                  initial={{ y: -260, scaleY: 1.3 }}
                  animate={{ y: 0, scaleY: [1.3, 0.75, 1] }}
                  transition={{ delay: i * 0.12, duration: 0.42, ease: "easeIn" }}
                >
                  <Bust look={PLAYER_LOOKS[seat.face]} />
                </motion.span>
              );
            })}
        </div>
      </div>

      {answer ? (
        <motion.p
          className="ghar-answer"
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          <b>{LANGUAGE_NAMES[answer.language]}</b>, spoken in{" "}
          {answer.homeStates.map((code) => STATES[code].name).join(" and ")}
        </motion.p>
      ) : (
        <Button
          disabled={!canMove || !selected}
          onClick={() => {
            effects.submit();
            setIsPinDropped(true);
            onMove({ stateCode: selected! });
          }}
        >
          {isPinDropped ? "Pin dropped!" : selected ? `Drop pin on ${STATES[selected].name}` : "Tap a state"}
        </Button>
      )}
    </div>
  );
}

function JourneyHome({ from, to }: { from: StateCode; to: StateCode }) {
  const start = getTileCenter(from);
  const end = getTileCenter(to);
  const bend = 14;
  return (
    <svg className="journey" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <motion.path
        d={`M${start.x} ${start.y}Q${(start.x + end.x) / 2} ${Math.min(start.y, end.y) - bend} ${end.x} ${end.y}`}
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      />
    </svg>
  );
}

const getTileCenter = (code: StateCode) => ({
  x: ((STATES[code].column - 0.5) / MAP_COLUMNS) * 100,
  y: ((STATES[code].row + 0.5) / MAP_ROWS) * 100,
});
