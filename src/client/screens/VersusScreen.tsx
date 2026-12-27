import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../art/characters.ts";
import type { MatchView, RivalKind, SeatView } from "../../protocol/messages.ts";
import { Bust } from "../parts/Drawing.tsx";
import { getServerNowMs } from "../server-clock.ts";
import { effects } from "../sound.ts";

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

  useEffect(() => {
    const SLAM_LANDS_MS = 480;
    const slam = setTimeout(effects.slam, SLAM_LANDS_MS);
    return () => clearTimeout(slam);
  }, []);
  useEffect(() => {
    if (secondsLeft > 0 && secondsLeft <= COUNT_FROM) effects.countdown();
  }, [secondsLeft]);

  return (
    <main className={`screen versus ${match.gameId}`}>
      <Side seat={me} side="top" label="you" />
      <Side seat={rival} side="bottom" label={KIND_LABELS[rival.kind]} />
      <motion.div
        className="versus-mark"
        initial={{ scale: 5, opacity: 0, rotate: 40 }}
        animate={{ scale: 1, opacity: 1, rotate: -8 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 420, damping: 19 }}
      >
        <motion.span key={secondsLeft} initial={{ scale: 1.8 }} animate={{ scale: 1 }}>
          {secondsLeft > COUNT_FROM ? "vs" : Math.max(1, secondsLeft)}
        </motion.span>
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
