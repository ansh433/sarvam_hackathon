import { motion } from "motion/react";
import type { ReactNode } from "react";
import { drawFlowerLamp } from "../../art/ornament.ts";
import { Drawing } from "./Drawing.tsx";

export type Light = "red" | "yellow" | "green";

const LIGHTS: Light[] = ["red", "yellow", "green"];
const LIT_ART: Record<Light, string> = {
  red: drawFlowerLamp("#ff2436", "#ffb3b8"),
  yellow: drawFlowerLamp("#ffb700", "#fff3a0"),
  green: drawFlowerLamp("#14b85a", "#c8ffb0"),
};
const UNLIT_ART: Record<Light, string> = {
  red: drawFlowerLamp("#5c1730", "#3f1029"),
  yellow: drawFlowerLamp("#5c4420", "#40301c"),
  green: drawFlowerLamp("#174a34", "#0f3529"),
};

/** Every game starts the same way: red while waiting, yellow once a rival is found, green to go. */
export function TrafficLight({ light, children }: { light: Light; children?: ReactNode }) {
  return (
    <div className="traffic-light">
      {LIGHTS.map((lamp) => {
        const isLit = lamp === light;
        return (
          <span key={lamp} className={`lamp ${lamp} ${isLit ? "lit" : ""}`}>
            <motion.span
              key={isLit ? "lit" : "unlit"}
              className="lamp-flower"
              initial={{ scale: isLit ? 0.4 : 1, rotate: isLit ? -90 : 0 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 13 }}
            >
              <Drawing viewBox="0 0 100 100" art={isLit ? LIT_ART[lamp] : UNLIT_ART[lamp]} />
            </motion.span>
            {isLit && children}
          </span>
        );
      })}
    </div>
  );
}
