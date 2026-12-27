import { animate } from "motion/react";
import { useEffect, useRef } from "react";

/** Rolls from the last number to the new one, so a player sees points arrive. */
export function CountUp({ value, durationSeconds = 0.7 }: { value: number; durationSeconds?: number }) {
  const elementRef = useRef<HTMLSpanElement>(null);
  const shownRef = useRef(0);

  useEffect(() => {
    const rolling = animate(shownRef.current, value, {
      duration: shownRef.current === value ? 0 : durationSeconds,
      ease: "easeOut",
      onUpdate(number) {
        shownRef.current = number;
        if (elementRef.current) elementRef.current.textContent = String(Math.round(number));
      },
    });
    return () => rolling.stop();
  }, [value, durationSeconds]);

  return <span ref={elementRef}>{Math.round(shownRef.current)}</span>;
}
