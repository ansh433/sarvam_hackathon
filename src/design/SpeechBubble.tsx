import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

type SpeechBubbleProps = {
  isSpeaking: boolean;
  onReplay: () => void;
  answer: { spokenText?: string; englishText: string } | null;
  children: ReactNode;
};

/** Sound waves while the voice plays, a replay button after it, and the words once the step is over. */
export function SpeechBubble({ isSpeaking, onReplay, answer, children }: SpeechBubbleProps) {
  return (
    <motion.div
      layout
      className="bubble"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.25 }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {answer ? (
          <motion.span key="answer" className="bubble-answer" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {answer.spokenText && <span>{answer.spokenText}</span>}
            <small>{answer.englishText}</small>
          </motion.span>
        ) : isSpeaking ? (
          <motion.span key="speaking" className="bubble-row" exit={{ opacity: 0 }}>
            <span className="waves" role="img" aria-label="Speaking">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <i key={i} />
              ))}
            </span>
            {children}
          </motion.span>
        ) : (
          <motion.button key="replay" type="button" className="bubble-row" onClick={onReplay} exit={{ opacity: 0 }}>
            <svg viewBox="0 0 24 24" width="22" aria-hidden="true">
              <path
                d="M5 12a7 7 0 1 0 2.4-5.3M7.5 2.5v4.6h4.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Hear it again
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
