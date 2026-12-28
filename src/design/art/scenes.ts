import type { GameId } from "../../games/game.ts";
import { STATES } from "../../games/ghar-kahan/state-map.ts";
import { placeCutout } from "./bust.ts";
import { CUSTOMER_LOOKS, MAA_LOOK } from "./characters.ts";
import { placeFoodCutout } from "./food.ts";
import { MELA_SCENE } from "./mela.ts";
import { drawGarland, drawLotus, drawStarburst, drawSunburst, PAINT } from "./ornament.ts";
import { SCAM_SCENE } from "./phone-call.ts";
import { PICTURE_SCENE } from "./pictures.ts";
import { RUKO_SCENE } from "./stage.ts";

/** Backgrounds in a 400 by 240 box. */
/** Behind the customer. Kept to two close colours so the customer and the order stand out. */
export function drawDhabaBackdrop(color: string, rayColor: string): string {
  return `<rect width="400" height="240" fill="${color}"/>` + drawSunburst(200, 170, 420, 18, rayColor);
}

const drawCornerFlowers = () => drawLotus(34, 236, 0.72) + drawLotus(366, 236, 0.72);

const dhabaScene =
  `<rect width="400" height="240" fill="${PAINT.red}"/>` +
  drawSunburst(200, 128, 330, 18, "#f0333c") +
  drawStarburst(200, 132, 116, 22, PAINT.yellow, 0.88) +
  drawStarburst(200, 132, 100, 22, PAINT.orange, 0.88) +
  placeCutout(CUSTOMER_LOOKS.g2!, 12, 92, 1.06) +
  placeCutout(CUSTOMER_LOOKS.g4!, 262, 92, 1.06) +
  placeCutout(CUSTOMER_LOOKS.g3!, 126, 54, 1.24) +
  drawGarland(0, 200, 6, 26, 13, 9) +
  drawGarland(200, 400, 6, 26, 13, 9) +
  `<path d="M0 214h400v26H0z" fill="${PAINT.blue}"/><path d="M0 210h400v5H0z" fill="${PAINT.yellow}"/>` +
  placeFoodCutout("samosa", 22, 166, 1.1, -10) +
  placeFoodCutout("lassi", 110, 158, 1.16, 6) +
  placeFoodCutout("chai", 230, 158, 1.16, -6) +
  placeFoodCutout("idli", 308, 172, 1.02, 8);

const gharScene =
  `<rect width="400" height="240" fill="${PAINT.blue}"/>` +
  drawSunburst(118, 130, 420, 20, "#3344f0") +
  drawStarburst(118, 138, 112, 20, PAINT.pink, 0.88) +
  drawStarburst(118, 138, 96, 20, PAINT.yellow, 0.88) +
  Object.entries(STATES)
    .map(([code, { column, row }], i) => {
      const fill = code === "MH" ? "#7be04a" : [PAINT.cream, "#ffb1d3", PAINT.yellow][i % 3];
      return `<rect x="${196 + column * 23}" y="${28 + row * 26}" width="20" height="23" rx="6" fill="${fill}"/>`;
    })
    .join("") +
  `<path d="M186 92Q214 52 246 130" stroke="#fff" stroke-width="5" stroke-dasharray="1 10" stroke-linecap="round" fill="none"/>` +
  placeCutout(MAA_LOOK, 36, 62, 1.38) +
  drawGarland(0, 200, 4, 22, 13, 8) +
  drawGarland(200, 400, 4, 22, 13, 8) +
  drawCornerFlowers();

export const GAME_SCENES: Record<GameId, string> = {
  "dhaba-rush": dhabaScene,
  "ghar-kahan": gharScene,
  "ruko-mat": RUKO_SCENE,
  "scam-ya-sach": SCAM_SCENE,
  "mele-mein": MELA_SCENE,
  "kya-dekha": PICTURE_SCENE,
};

export type GameColors = { background: string; rays: string; pop: string };

export const GAME_COLORS: Record<GameId, GameColors> = {
  "dhaba-rush": { background: PAINT.red, rays: "#f0333c", pop: PAINT.green },
  "ghar-kahan": { background: PAINT.blue, rays: "#3344f0", pop: PAINT.pink },
  "ruko-mat": { background: "#5b21b6", rays: "#6d2fd0", pop: PAINT.orange },
  "scam-ya-sach": { background: "#00798c", rays: "#0a90a5", pop: PAINT.red },
  "mele-mein": { background: "#3c2480", rays: "#4d309c", pop: PAINT.pink },
  "kya-dekha": { background: "#e0531f", rays: "#ee6a35", pop: PAINT.blue },
};
