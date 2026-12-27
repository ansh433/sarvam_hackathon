import { motion, type HTMLMotionProps } from "motion/react";

type ButtonProps = HTMLMotionProps<"button"> & { look?: "gold" | "white" | "ghost" };

/** Sits on a solid edge and sinks into it when pressed. */
export function Button({ look = "gold", className = "", ...props }: ButtonProps) {
  return (
    <motion.button
      type="button"
      className={`button ${look} ${className}`}
      whileTap={{ y: 5, boxShadow: "0 0px 0 rgba(0,0,0,.32)" }}
      transition={{ type: "spring", stiffness: 900, damping: 28 }}
      {...props}
    />
  );
}

export function CloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="close" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
    </button>
  );
}
