import type { PlayerFace } from "../../protocol/faces.ts";
import type { Look } from "./bust.ts";

export const PLAYER_LOOKS: Record<PlayerFace, Look> = {
  meera: { skin: "#b97446", hair: "bun", clothes: "#6b2fb5", hasEarrings: true },
  arjun: { skin: "#a86638", hair: "short", clothes: "#0f7ac2", hasMoustache: true },
  kabir: { skin: "#d39a6a", hair: "curly", clothes: "#1e9e55" },
  diya: { skin: "#dca077", hair: "long", clothes: "#e52a62", hairColor: "#4a1d12" },
  rohan: { skin: "#9c5c34", hair: "short", clothes: "#e24a1c", hasBeard: true, hasGlasses: true },
  zoya: { skin: "#b97a4c", hair: "bun", clothes: "#0a8f8f", hasGlasses: true, hasEarrings: true },
  bittu: { skin: "#d19a68", hair: "turban", hairColor: "#ff8a00", clothes: "#2740d9", hasBeard: true },
  ammu: { skin: "#8f5430", hair: "long", clothes: "#ffb000", hasBindi: true, hasEarrings: true, hasGlasses: true },
};

/** Keys are the customer names used in Dhaba Rush challenges. */
export const CUSTOMER_LOOKS: Record<string, Look> = {
  g1: { skin: "#b97446", hair: "short", clothes: "#f3c21c", hasMoustache: true },
  g2: { skin: "#c98a5b", hair: "turban", hairColor: "#e8408c", clothes: "#28408f", hasMoustache: true },
  g3: { skin: "#8f5430", hair: "long", clothes: "#7a2fb0", hasBindi: true, hasEarrings: true },
  g4: {
    skin: "#cf9566",
    hair: "bun",
    hairColor: "#7d7480",
    clothes: "#d5243c",
    hasGlasses: true,
    hasBindi: true,
    hasEarrings: true,
  },
};

export const MAA_LOOK: Look = {
  skin: "#c4824f",
  hair: "long",
  clothes: "#b1163c",
  dupatta: "#ff7a1a",
  hasBindi: true,
  hasEarrings: true,
};
