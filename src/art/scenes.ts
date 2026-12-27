import type { GameId } from "../games/game.ts";
import { STATES } from "../games/ghar-kahan/state-map.ts";
import { placeBust } from "./bust.ts";
import { CUSTOMER_LOOKS, MAA_LOOK } from "./characters.ts";
import { placeFood } from "./food.ts";

/** Backgrounds in a 400 by 240 box. */
export const DHABA_WALL = `<rect width="400" height="240" fill="#0c9a92"/><path d="M0 150h400v90H0z" fill="#077b77"/><path d="M0 146h400v6H0z" fill="#ffc21a"/>
 <g fill="#ffd45c">${[20,60,100,140,180,220,260,300,340,380].map((x,i)=>`<circle cx="${x}" cy="${20+Math.sin(i*.7)*7}" r="6"/>`).join("")}</g>
 <path d="M0 16Q50 34 100 16T200 18 300 14 400 20" stroke="#054e4c" stroke-width="2.500" fill="none"/>
 <g fill="#0a857f"><path d="M22 60h66v70H22zM312 60h66v70h-66z"/></g>
 <g>${[0,1,2].map(i=>`<ellipse cx="${36+i*19}" cy="86" rx="8" ry="16" fill="#dfe7ea"/><ellipse cx="${326+i*19}" cy="86" rx="8" ry="16" fill="#dfe7ea"/>`).join("")}<path d="M22 102h66v5H22zM312 102h66v5h-66z" fill="#ff7a3d"/></g>`;

const dhabaScene =
  DHABA_WALL +
  placeBust(CUSTOMER_LOOKS.g2!, 20, 64, 1) +
  placeBust(CUSTOMER_LOOKS.g3!, 140, 50, 1.12) +
  placeBust(CUSTOMER_LOOKS.g1!, 272, 64, 1) +
  `<path d="M0 192h400v48H0z" fill="#c5281a"/><path d="M0 186h400v10H0z" fill="#ff7a3d"/>` +
  (["chai", "samosa", "dosa", "idli", "lassi"] as const).map((food, i) => placeFood(food, 18 + i * 76, 166, 0.98)).join("");

const gharScene =
  `<rect width="400" height="240" fill="#2740d9"/><circle cx="330" cy="40" r="150" fill="#3350ee"/>` +
  Object.entries(STATES)
    .map(([code, { column, row }]) => {
      const fill = code === "MH" ? "#7be04a" : "#ffe9b8";
      return `<rect x="${150 + column * 27}" y="${14 + row * 31}" width="24" height="27" rx="7" fill="${fill}"/>`;
    })
    .join("") +
  `<path d="M112 128Q150 70 214 146" stroke="#ff5a36" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round" fill="none"/>` +
  placeBust(MAA_LOOK, -14, 74, 1.32);

export const GAME_SCENES: Record<GameId, string> = {
  "dhaba-rush": dhabaScene,
  "ghar-kahan": gharScene,
};

export type GameColors = { background: string; deep: string; pop: string };

export const GAME_COLORS: Record<GameId, GameColors> = {
  "dhaba-rush": { background: "#0c9a92", deep: "#066b69", pop: "#e63322" },
  "ghar-kahan": { background: "#2740d9", deep: "#1a2ba0", pop: "#ff5a36" },
};
