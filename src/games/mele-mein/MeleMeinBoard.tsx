import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { MAA_LOOK } from "../../design/art/characters.ts";
import { drawShawl, MELA_ART } from "../../design/art/mela.ts";
import { Button } from "../../design/Button.tsx";
import { popPetalsAt } from "../../design/celebrate.ts";
import { Bust, Drawing } from "../../design/Drawing.tsx";
import { type CrowdVoice, effects, startCrowd } from "../../design/sound.ts";
import type { BoardProps } from "../boards.ts";
import { LANGUAGE_NAMES } from "../languages.ts";
import type { FairAnswer, FairMove, FairSearchView, FairSpot } from "./mele-mein.types.ts";

const SHAWL_COLORS = ["#d9141e", "#ff7a00", "#0a8040", "#f0177a", "#1c2bd6", "#19b5e6", "#8a35d0"];
/** All of these are in parts of the fair's width. */
const HEARING_DISTANCE = 0.42;
const REACHING_DISTANCE = 0.17;
/** Even far away, the crowd is never quite silent. */
const CROWD_MURMUR = 0.035;
const TORCH_START: FairSpot = { x: 50, y: 58 };
const KEY_STEPS: Record<string, FairSpot> = {
  ArrowLeft: { x: -4, y: 0 },
  ArrowRight: { x: 4, y: 0 },
  ArrowUp: { x: 0, y: -4 },
  ArrowDown: { x: 0, y: 4 },
};

export function MeleMeinBoard(props: BoardProps<FairSearchView, FairMove, FairAnswer>) {
  const { stepView, answer, results, myPlayerId, isSpeaking, canMove, onMove, onReplay } = props;
  const { crowd } = stepView;
  const [isSearching, setIsSearching] = useState(false);
  const [torch, setTorch] = useState(TORCH_START);
  const [hasMovedTorch, setHasMovedTorch] = useState(false);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const fairRef = useRef<HTMLDivElement>(null);

  const distances = crowd.map(({ spot }) => measureDistance(torch, spot, fairRef.current));
  const nearest = distances.indexOf(Math.min(...distances));
  const isInReach = distances[nearest]! <= REACHING_DISTANCE;
  const didFind = results.find((result) => result.playerId === myPlayerId)?.score.outcome === "perfect";

  useCrowdVoices(
    crowd.map(({ clip }) => clip),
    isSearching && canMove && !isSpeaking,
    crowd.map(({ spot }, i) => ({
      loudness: CROWD_MURMUR + Math.max(0, 1 - distances[i]! / HEARING_DISTANCE) ** 2,
      side: Math.max(-0.8, Math.min(0.8, ((spot.x - torch.x) / 100) * 2)),
    })),
  );

  useEffect(() => {
    const maa = answer && fairRef.current?.querySelector(".fair-person.lost")?.getBoundingClientRect();
    if (maa && didFind) popPetalsAt(maa.x + maa.width / 2, maa.y + maa.height / 2);
  }, [answer, didFind]);

  function moveTorch(spot: FairSpot) {
    setTorch({ x: Math.max(4, Math.min(96, spot.x)), y: Math.max(10, Math.min(97, spot.y)) });
    setHasMovedTorch(true);
  }
  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (!canMove || (event.type === "pointermove" && event.buttons === 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTorch({
      x: ((event.clientX - box.x) / box.width) * 100,
      y: ((event.clientY - box.y) / box.height) * 100,
    });
  }
  function followKeys(event: KeyboardEvent) {
    const step = KEY_STEPS[event.key];
    if (!step || !canMove) return;
    event.preventDefault();
    moveTorch({ x: torch.x + step.x, y: torch.y + step.y });
  }

  return (
    <div className="mela-board">
      <div
        ref={fairRef}
        className={`fair ${answer ? "bright" : ""}`}
        style={{ "--x": `${torch.x}%`, "--y": `${torch.y}%` } as CSSProperties}
        role="application"
        aria-label="The fair. Drag, or use the arrow keys, to move your torch."
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the torch also moves with the arrow keys.
        tabIndex={0}
        onPointerDown={followPointer}
        onPointerMove={followPointer}
        onKeyDown={followKeys}
      >
        <Drawing className="fair-art" viewBox="0 0 400 700" art={MELA_ART} fit="slice" />
        {crowd.map(({ clip, spot }, i) => {
          const isLost = answer?.lostPersonIndex === i;
          const isLit = !answer && isInReach && i === nearest;
          return (
            <div
              key={clip}
              className={`fair-person ${isLit ? "lit" : ""} ${isLost ? "lost" : ""}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, zIndex: Math.round(spot.y) }}
            >
              {isLost ? (
                <motion.div initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ duration: 0.5 }}>
                  <Bust look={MAA_LOOK} />
                </motion.div>
              ) : (
                <Drawing viewBox="0 0 80 110" art={drawShawl(SHAWL_COLORS[i % SHAWL_COLORS.length]!, i % 2 === 0)} />
              )}
              {answer && (
                <small>
                  {LANGUAGE_NAMES[answer.languages[i]!]}
                  {pickedIndex === i && !isLost && <b>your pick</b>}
                </small>
              )}
            </div>
          );
        })}
        <div className="fair-dark" aria-hidden="true" />
        {isSearching && !hasMovedTorch && !answer && <p className="fair-hint">Drag the torch and listen</p>}
        {pickedIndex !== null && !answer && <p className="fair-hint">You walk up and tap a shoulder...</p>}

        <AnimatePresence>
          {!isSearching && !answer && (
            <motion.div className="lost-poster" exit={{ y: "-130%", rotate: -14 }} transition={{ duration: 0.35 }}>
              <b className="painted">लापता!</b>
              <div className="stamp">
                <Bust look={MAA_LOOK} isTalking={isSpeaking} />
              </div>
              <h2>Maa is lost</h2>
              <p>Remember how she sounds.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!answer && (
        <div className="fair-keys">
          <Button look="white" disabled={!canMove || isSpeaking} onClick={onReplay}>
            Hear Maa
          </Button>
          {isSearching ? (
            <Button
              disabled={!canMove || !isInReach}
              onClick={() => {
                effects.submit();
                setPickedIndex(nearest);
                onMove({ personIndex: nearest });
              }}
            >
              This is Maa!
            </Button>
          ) : (
            <Button
              disabled={!canMove}
              onClick={() => {
                effects.tap();
                setIsSearching(true);
              }}
            >
              Search
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

type VoicePlace = { loudness: number; side: number };

function useCrowdVoices(clips: string[], isPlaying: boolean, places: VoicePlace[]) {
  const [voices, setVoices] = useState<CrowdVoice[]>([]);
  const clipList = clips.join(" ");

  useEffect(() => {
    if (!isPlaying) return;
    let isCurrent = true;
    let stop = () => {};
    startCrowd(clipList.split(" ")).then(
      (started) => {
        if (!isCurrent) return started.stop();
        stop = started.stop;
        setVoices(started.voices);
      },
      (error: unknown) => console.error("The crowd's voices didn't load", error),
    );
    return () => {
      isCurrent = false;
      stop();
      setVoices([]);
    };
  }, [clipList, isPlaying]);

  // Runs on every move of the torch, which is exactly when the places change.
  useEffect(() => voices.forEach((voice, i) => voice.setPlace(places[i]!.loudness, places[i]!.side)));
}

/** In parts of the fair's width, so it feels the same on every phone. */
function measureDistance(from: FairSpot, to: FairSpot, fair: HTMLElement | null): number {
  const heightPerWidth = fair ? fair.clientHeight / fair.clientWidth : 1.4;
  return Math.hypot((from.x - to.x) / 100, ((from.y - to.y) / 100) * heightPerWidth);
}
