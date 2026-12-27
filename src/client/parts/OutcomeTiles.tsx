import { motion } from "motion/react";
import type { StepOutcome, StepScore } from "../../games/game.ts";

const OUTCOME_LABELS: Record<StepOutcome, string> = { perfect: "perfect", partial: "partly right", missed: "missed" };

export function OutcomeTiles({ stepScores }: { stepScores: StepScore[] }) {
  return (
    <div className="tiles" role="img" aria-label={stepScores.map(({ outcome }) => OUTCOME_LABELS[outcome]).join(", ")}>
      {stepScores.map(({ outcome }, i) => (
        <motion.i
          key={i}
          className={outcome}
          initial={{ rotateY: 180, scale: 0.4 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 320, damping: 16 }}
        />
      ))}
    </div>
  );
}
