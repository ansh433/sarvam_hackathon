import { motion } from "motion/react";
import { effects } from "../sound.ts";

/** The way into every game: a truck's tailgate that honks when pressed. */
export function HornButton({ hint, onClick }: { hint: string; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      className="horn-button"
      aria-label={`Horn OK Please. ${hint}`}
      onClick={() => {
        effects.horn();
        onClick();
      }}
      whileTap={{ y: 5, rotate: [0, -1.5, 1.5, -1, 0], boxShadow: "0 0px 0 rgba(0,0,0,.32)" }}
      transition={{ duration: 0.22 }}
    >
      <span className="horn-words" aria-hidden="true">
        <b>HORN</b>
        <i>OK</i>
        <b>PLEASE</b>
      </span>
      <small>{hint}</small>
    </motion.button>
  );
}
