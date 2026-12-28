import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Bust } from "../../design/Drawing.tsx";
import { effects } from "../../design/sound.ts";
import { TrafficLight } from "../../design/TrafficLight.tsx";
import type { MatchView, RivalKind, SeatView } from "../../protocol/messages.ts";
import { getServerNowMs } from "../server-clock.ts";

const COUNT_FROM = 3;
const TICK_CHECK_MS = 50;

const KIND_LABELS: Record<RivalKind, string> = {
  live: "live right now",
  recording: "saved run",
  practice: "practice rival",
};

type VersusScreenProps = { match: MatchView; me: SeatView; rival: SeatView; startsAtMs: number };

/** Hides loading the voices behind the two faces meeting, then counts down to the shared start. */
export function VersusScreen({ match, me, rival, startsAtMs }: VersusScreenProps) {
  const secondsLeft = useSecondsLeft(startsAtMs);

  const [hasLanded, setHasLanded] = useState(false);

  useEffect(() => {
    const FACES_LAND_MS = 480;
    const landing = setTimeout(() => {
      effects.slam();
      setHasLanded(true);
    }, FACES_LAND_MS);
    return () => clearTimeout(landing);
  }, []);
  useEffect(() => {
    if (secondsLeft > 0 && secondsLeft <= COUNT_FROM) effects.countdown();
  }, [secondsLeft]);

  return (
    <main className={`screen versus ${match.gameId}`}>
      <Side seat={me} side="top" label="you" />
      <Side seat={rival} side="bottom" label={KIND_LABELS[rival.kind]} />
      <motion.div
        className="versus-light"
        initial={{ y: "-90dvh", rotate: -30 }}
        animate={{ y: 0, rotate: -13 }}
        transition={{ delay: 0.15, type: "spring", stiffness: 210, damping: 17 }}
      >
        <TrafficLight light={hasLanded ? "yellow" : "red"}>
          {hasLanded && (
            <motion.b className="lamp-count" key={secondsLeft} initial={{ scale: 1.9 }} animate={{ scale: 1 }}>
              {secondsLeft > COUNT_FROM ? "vs" : Math.max(1, secondsLeft)}
            </motion.b>
          )}
        </TrafficLight>
      </motion.div>
    </main>
  );
}

function Side({ seat, side, label }: { seat: SeatView; side: "top" | "bottom"; label: string }) {
  const comesFrom = side === "top" ? "-100%" : "100%";
  return (
    <motion.section
      className={`side ${side}`}
      initial={{ x: comesFrom }}
      animate={{ x: 0 }}
      transition={{ type: "spring", stiffness: 210, damping: 20 }}
    >
      <motion.div
        className="side-face"
        initial={{ x: comesFrom }}
        animate={{ x: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 15, delay: 0.12 }}
      >
        <Bust look={PLAYER_LOOKS[seat.face]} />
      </motion.div>
      <div className="side-name">
        <h2>{seat.name}</h2>
        <p>{label}</p>
      </div>
    </motion.section>
  );
}

function useSecondsLeft(startsAtMs: number): number {
  const calculate = () => Math.ceil((startsAtMs - getServerNowMs()) / 1000);
  const [secondsLeft, setSecondsLeft] = useState(calculate);
  useEffect(() => {
    const ticking = setInterval(() => setSecondsLeft(calculate()), TICK_CHECK_MS);
    return () => clearInterval(ticking);
  }, [startsAtMs]);
  return secondsLeft;
}
