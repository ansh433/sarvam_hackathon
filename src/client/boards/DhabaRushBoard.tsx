import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { CUSTOMER_LOOKS } from "../../art/characters.ts";
import { drawGarland, drawLotus } from "../../art/ornament.ts";
import { drawDhabaBackdrop } from "../../art/scenes.ts";
import {
  FOOD_IDS,
  MAX_OF_ONE_FOOD,
  type DhabaAnswer,
  type DhabaMove,
  type DhabaOrderView,
  type FoodId,
  type Plate,
} from "../../games/dhaba-rush/dhaba-rush.types.ts";
import { LANGUAGE_NAMES } from "../../games/languages.ts";
import { Button } from "../parts/Button.tsx";
import { Bust, Drawing, Food, Scene } from "../parts/Drawing.tsx";
import { effects } from "../sound.ts";
import type { BoardProps } from "./board.ts";
import { SpeechBubble } from "./SpeechBubble.tsx";

type Flight = { id: number; food: FoodId; from: DOMRect; to: DOMRect };

/** More than this many drawings of one food no longer fit on the plate, so the count tells the rest. */
const MAX_DRAWN_PER_FOOD = 4;

/** Each customer changes the light, so a new order feels like a new scene. */
const BACKDROPS: Record<string, string> = {
  g1: drawDhabaBackdrop("#0f9f5b", "#14b369"),
  g2: drawDhabaBackdrop("#1c2bd6", "#2c3df0"),
  g3: drawDhabaBackdrop("#f0177a", "#ff3890"),
  g4: drawDhabaBackdrop("#ff7a00", "#ff9224"),
};
const GARLAND_ART = drawGarland(0, 200, 4, 26, 13, 10) + drawGarland(200, 400, 4, 26, 13, 10);
const LOTUS_ART = drawLotus(60, 62, 1);

export function DhabaRushBoard(props: BoardProps<DhabaOrderView, DhabaMove, DhabaAnswer>) {
  const { stepView, answer, results, myPlayerId, isSpeaking, canMove, onMove, onReplay } = props;
  const [plate, setPlate] = useState<Plate>({});
  const [flights, setFlights] = useState<Flight[]>([]);
  const nextFlightId = useRef(0);
  const thaliRef = useRef<HTMLDivElement>(null);

  const foodsOnPlate = FOOD_IDS.filter((food) => plate[food]);
  const myOutcome = results.find((result) => result.playerId === myPlayerId)?.score.outcome;
  const isServed = !canMove && foodsOnPlate.length > 0;

  function addFood(food: FoodId, button: HTMLElement) {
    const count = plate[food] ?? 0;
    if (!canMove || count >= MAX_OF_ONE_FOOD || !thaliRef.current) return;
    effects.addFood(count + 1);
    setPlate({ ...plate, [food]: count + 1 });
    const flight = {
      id: nextFlightId.current++,
      food,
      from: button.getBoundingClientRect(),
      to: thaliRef.current.getBoundingClientRect(),
    };
    setFlights((current) => [...current, flight]);
  }

  function removeFood(food: FoodId) {
    if (!canMove) return;
    effects.removeFood();
    setPlate({ ...plate, [food]: (plate[food] ?? 0) - 1 });
  }

  return (
    <div className="dhaba-board">
      <div className="dhaba-scene">
        <Scene art={BACKDROPS[stepView.customer] ?? BACKDROPS.g1!} />
        <Drawing className="garland" viewBox="0 -8 400 52" art={GARLAND_ART} />
        <Drawing className="scene-lotus left" viewBox="0 0 120 80" art={LOTUS_ART} />
        <Drawing className="scene-lotus right" viewBox="0 0 120 80" art={LOTUS_ART} />
        <SpeechBubble isSpeaking={isSpeaking} onReplay={onReplay} answer={answer}>
          {LANGUAGE_NAMES[stepView.language]}
        </SpeechBubble>
        <motion.div
          className="customer"
          initial={{ x: "130%", rotate: 6 }}
          animate={{ x: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 130, damping: 14 }}
        >
          <motion.div
            animate={
              myOutcome === "perfect"
                ? { y: [0, -26, 0, -14, 0] }
                : myOutcome
                  ? { x: [0, -9, 9, -7, 7, 0] }
                  : { y: 0 }
            }
            transition={{ duration: 0.6 }}
          >
            <Bust
              look={CUSTOMER_LOOKS[stepView.customer] ?? CUSTOMER_LOOKS.g1!}
              isTalking={isSpeaking}
              mood={myOutcome && myOutcome !== "perfect" ? "upset" : "happy"}
            />
          </motion.div>
        </motion.div>
      </div>

      <div className="dhaba-counter">
        <motion.div
          ref={thaliRef}
          className="thali"
          animate={isServed ? { y: -34, scale: 0.94, rotate: -2 } : { y: 0, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 15 }}
        >
          {answer ? (
            <CheckedPlate served={plate} ordered={answer.plate} />
          ) : (
            <>
              {foodsOnPlate.length === 0 && <span className="thali-empty">Tap food to fill the plate</span>}
              <AnimatePresence mode="popLayout">
                {foodsOnPlate.map((food) => (
                  <motion.button
                    layout
                    type="button"
                    key={food}
                    className="thali-pile"
                    aria-label={`Take off one ${food}. ${plate[food]} on the plate`}
                    onClick={() => removeFood(food)}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.12 }}
                  >
                    <FoodPile food={food} count={plate[food]!} />
                    <motion.b key={plate[food]} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>
                      {plate[food]}
                    </motion.b>
                  </motion.button>
                ))}
              </AnimatePresence>
            </>
          )}
        </motion.div>

        {!answer && (
          <>
            <div className="number-hints">
              {stepView.numberHints.map((hint) => (
                <span key={hint}>{hint}</span>
              ))}
            </div>
            <div className="menu">
              {FOOD_IDS.map((food, i) => (
                <motion.button
                  type="button"
                  key={food}
                  className={`menu-food ${food}`}
                  aria-label={`Add one ${food}`}
                  disabled={!canMove}
                  onClick={(event) => addFood(food, event.currentTarget)}
                  initial={{ y: 60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  whileTap={{ scale: 0.9, y: 4 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22, delay: i * 0.035 }}
                >
                  <Food food={food} />
                  <span>{food}</span>
                </motion.button>
              ))}
            </div>
            <Button
              disabled={!canMove || foodsOnPlate.length === 0}
              onClick={() => {
                effects.submit();
                onMove({ plate });
              }}
            >
              {isServed ? "Served!" : "Serve"}
            </Button>
          </>
        )}
      </div>

      {flights.map(({ id, food, from, to }) => (
        <motion.div
          key={id}
          className="flying-food"
          initial={{ x: from.x + from.width / 2 - 26, y: from.y, scale: 1.1 }}
          animate={{
            x: to.x + to.width / 2 - 26,
            y: [from.y, Math.min(from.y, to.y) - 46, to.y + to.height / 2 - 26],
            scale: [1.1, 1.25, 0.5],
            rotate: [0, 160, 340],
          }}
          transition={{ duration: 0.34, ease: "easeOut" }}
          onAnimationComplete={() => setFlights((current) => current.filter((flight) => flight.id !== id))}
        >
          <Food food={food} />
        </motion.div>
      ))}
    </div>
  );
}

const FoodPile = ({ food, count }: { food: FoodId; count: number }) => (
  <span className="pile">
    {Array.from({ length: Math.min(count, MAX_DRAWN_PER_FOOD) }, (_, i) => (
      <motion.span
        key={i}
        initial={{ y: -22, rotate: -20 }}
        animate={{ y: -i * 5, rotate: (i % 2 ? 1 : -1) * i * 4 }}
        transition={{ type: "spring", stiffness: 500, damping: 17 }}
      >
        <Food food={food} />
      </motion.span>
    ))}
  </span>
);

/** What was served beside what was ordered, so a mistake teaches the number that was missed. */
function CheckedPlate({ served, ordered }: { served: Plate; ordered: Plate }) {
  const foods = FOOD_IDS.filter((food) => served[food] || ordered[food]);
  return foods.map((food, i) => {
    const servedCount = served[food] ?? 0;
    const orderedCount = ordered[food] ?? 0;
    const isRight = servedCount === orderedCount;
    return (
      <motion.div
        key={food}
        className={`checked-food ${isRight ? "right" : "wrong"}`}
        initial={{ rotateX: 90 }}
        animate={{ rotateX: 0 }}
        transition={{ delay: 0.15 + i * 0.1, type: "spring", stiffness: 300, damping: 16 }}
      >
        <Food food={food} />
        <b>{orderedCount}</b>
        <small>{isRight ? "right" : `you: ${servedCount}`}</small>
      </motion.div>
    );
  });
}
