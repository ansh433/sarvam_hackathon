import { drawBust, type Look } from "./bust.ts";
import { PLAYER_LOOKS } from "./characters.ts";
import { drawGarland, drawStarburst, drawSunburst, PAINT } from "./ornament.ts";

/** A telephone receiver in a 74 by 74 box. */
export const RECEIVER_PATH =
  "M4 14C2 6 8 2 14 4l10 4q5 2 4 8l-2 8q8 14 20 22l8-3q6-1 8 4l4 11q1 7-7 8C28 66 4 38 4 14z";

/** The mask a caller wears once they're caught. Fits over a 120 by 132 bust. */
export const drawThief = (look: Look): string =>
  `${drawBust(look, "upset")}<path d="M24 44q36-12 72 0v20q-14 8-30 0l-6-6-6 6q-16 8-30 0z" fill="${PAINT.ink}"/>
  <ellipse cx="46" cy="56" rx="9" ry="6" fill="#fff"/><ellipse cx="74" cy="56" rx="9" ry="6" fill="#fff"/>
  <circle cx="48" cy="56" r="3.500"/><circle cx="76" cy="56" r="3.500"/>`;

const TEAL = "#00798c";
const thief = drawThief(PLAYER_LOOKS.rohan);

export const SCAM_SCENE =
  `<rect width="400" height="240" fill="${TEAL}"/>` +
  drawSunburst(200, 128, 420, 20, "#0a90a5") +
  drawStarburst(150, 134, 118, 22, PAINT.red, 0.88) +
  drawStarburst(150, 134, 102, 22, PAINT.yellow, 0.88) +
  `<g transform="translate(66 46) scale(1.42)"><g stroke="#fff" stroke-width="9" stroke-linejoin="round">${thief}</g>${thief}</g>` +
  `<g transform="translate(308 116) rotate(-12)"><circle r="58" fill="${PAINT.red}" stroke="${PAINT.ink}" stroke-width="7"/><circle r="47" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
    <path d="${RECEIVER_PATH}" fill="#fff" transform="rotate(135) scale(.92) translate(-37 -37)"/></g>` +
  drawGarland(0, 200, 4, 22, 13, 8) +
  drawGarland(200, 400, 4, 22, 13, 8);
