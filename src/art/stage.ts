import { placeCutout } from "./bust.ts";
import { PLAYER_LOOKS } from "./characters.ts";
import { PAINT, drawGarland, drawStarburst, drawSunburst } from "./ornament.ts";

/** An old stage microphone on its stand, in a 100 by 180 box. */
export const MIC_ART = `
  <path d="M46 84h8v96h-8z" fill="${PAINT.ink}"/><path d="M22 44c0 40 56 40 56 0" fill="none" stroke="${PAINT.ink}" stroke-width="7"/>
  <rect x="26" y="4" width="48" height="68" rx="24" fill="#dfe8ec" stroke="${PAINT.ink}" stroke-width="5"/>
  <path d="M30 24h40M29 36h42M30 48h40" stroke="${PAINT.ink}" stroke-width="4"/>
  <path d="M27 58h46" stroke="${PAINT.red}" stroke-width="7"/><circle cx="50" cy="15" r="4" fill="${PAINT.yellow}"/>
  <path d="M34 80h32l-6 14H40z" fill="${PAINT.yellow}" stroke="${PAINT.ink}" stroke-width="4"/>`;

const drawCurtain = (side: 1 | -1) =>
  `<g transform="translate(${side === 1 ? 0 : 400}) scale(${side} 1)">
    <path d="M0 0h96C92 90 60 130 20 150 14 180 12 210 14 240H0z" fill="${PAINT.pink}"/>
    <path d="M24 0C26 80 18 120 6 150M50 0C50 74 34 112 12 142M74 0C72 66 50 108 18 140" fill="none" stroke="#a80b55" stroke-width="6"/>
    <path d="M4 140q16 12 30-4l4 12q-18 14-36 6z" fill="${PAINT.yellow}"/></g>`;

const PURPLE = "#5b21b6";
const PURPLE_RAYS = "#6d2fd0";

/** Where the player stands to talk. */
export const STAGE_ART =
  `<rect width="400" height="240" fill="${PURPLE}"/>` +
  drawSunburst(200, 150, 420, 20, PURPLE_RAYS) +
  drawStarburst(200, 150, 96, 22, PAINT.yellow, 0.9) +
  drawCurtain(1) +
  drawCurtain(-1);

export const RUKO_SCENE =
  `<rect width="400" height="240" fill="${PURPLE}"/>` +
  drawSunburst(200, 128, 420, 20, PURPLE_RAYS) +
  drawStarburst(200, 134, 120, 22, PAINT.orange, 0.88) +
  drawStarburst(200, 134, 103, 22, PAINT.yellow, 0.88) +
  drawCurtain(1) +
  drawCurtain(-1) +
  placeCutout(PLAYER_LOOKS.kabir, 118, 44, 1.42) +
  `<g transform="translate(222 98) rotate(10) scale(.92)">${MIC_ART}</g>` +
  drawGarland(0, 200, 4, 22, 13, 8) +
  drawGarland(200, 400, 4, 22, 13, 8);
