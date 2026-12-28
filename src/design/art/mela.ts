import { placeCutout } from "./bust.ts";
import { MAA_LOOK } from "./characters.ts";
import { drawGarland, drawMarigold, drawStarburst, PAINT } from "./ornament.ts";

const NIGHT = "#241156";
const GROUND = "#3c2480";
const CABIN_COLORS = [PAINT.pink, PAINT.yellow, PAINT.sky, PAINT.orange];

function drawFerrisWheel(cx: number, cy: number, radius: number): string {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    const [x, y] = [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)];
    return `<path d="M0 0L${x} ${y}" stroke="#7d4fd0" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${radius * 0.17}" fill="${CABIN_COLORS[i % 4]}" stroke="${PAINT.ink}" stroke-width="3"/>`;
  }).join("");
  return `<g transform="translate(${cx} ${cy})">
    <path d="M0 0L${-radius * 0.6} ${radius * 1.45}M0 0L${radius * 0.6} ${radius * 1.45}" stroke="${PAINT.ink}" stroke-width="9"/>
    <g class="wheel"><circle r="${radius}" fill="none" stroke="#a877f0" stroke-width="6"/>${spokes}</g>${drawMarigold(0, 0, radius * 0.24)}</g>`;
}

const drawTent = (x: number, y: number, width: number, color: string) =>
  `<g transform="translate(${x} ${y})" stroke="${PAINT.ink}" stroke-width="3" stroke-linejoin="round">
    <path d="M0 0L${width / 2} ${-width * 0.55}L${width} 0V${width * 0.5}H0z" fill="${color}"/>
    <path d="M${width / 2} ${-width * 0.55}L${width * 0.36} 0V${width * 0.5}H${width * 0.64}V0z" fill="${PAINT.cream}"/>
    <path d="M${width / 2} ${-width * 0.55}v-18l16 7-16 7z" fill="${PAINT.yellow}"/></g>`;

/** The fairground at night in a 400 by 700 box. The game lays its torchlight over this. */
export const MELA_ART =
  `<rect width="400" height="700" fill="${NIGHT}"/>${drawStarburst(326, 70, 40, 18, PAINT.yellow, 0.86)}` +
  `<rect y="236" width="400" height="464" fill="${GROUND}"/>` +
  drawFerrisWheel(96, 150, 78) +
  drawTent(206, 214, 96, PAINT.red) +
  drawTent(296, 230, 112, PAINT.green) +
  drawGarland(0, 200, 14, 24, 12, 8) +
  drawGarland(200, 400, 14, 24, 12, 8) +
  Array.from(
    { length: 16 },
    (_, i) =>
      `<ellipse cx="${(i * 97) % 400}" cy="${320 + ((i * 71) % 350)}" rx="${20 + (i % 3) * 12}" ry="5" fill="#4d309c"/>`,
  ).join("");

/** Someone wrapped in a shawl, seen from behind so only the voice tells who they are. 80 by 110. */
export function drawShawl(color: string, hasBun: boolean): string {
  const hair = hasBun
    ? `<circle cx="40" cy="10" r="9" fill="${PAINT.ink}"/><circle cx="40" cy="30" r="18" fill="${PAINT.ink}"/>`
    : `<path d="M22 32q0-22 18-22t18 22v34H22z" fill="${PAINT.ink}"/>`;
  return `<ellipse cx="40" cy="105" rx="32" ry="5" fill="#0006"/>
    <path d="M10 106C6 70 12 46 40 46s34 24 30 60z" fill="${color}" stroke="#fff" stroke-width="3"/>
    <path d="M40 48c26 0 31 24 28 57H54C60 80 58 58 40 48z" fill="#0003"/>
    <path d="M12 84q28 12 57 0M11 94q29 12 59 0" stroke="${PAINT.yellow}" stroke-width="3" fill="none"/>${hair}`;
}

export const MELA_SCENE =
  `<rect width="400" height="240" fill="${NIGHT}"/><rect y="196" width="400" height="44" fill="${GROUND}"/>` +
  drawFerrisWheel(78, 110, 66) +
  drawTent(290, 168, 104, PAINT.red) +
  drawStarburst(200, 134, 112, 22, PAINT.orange, 0.88) +
  drawStarburst(200, 134, 96, 22, PAINT.yellow, 0.88) +
  placeCutout(MAA_LOOK, 120, 50, 1.36) +
  [
    [14, PAINT.pink],
    [312, PAINT.sky],
  ]
    .map(([x, color], i) => `<g transform="translate(${x} 132) scale(.98)">${drawShawl(String(color), i === 0)}</g>`)
    .join("") +
  drawGarland(0, 200, 4, 22, 13, 8) +
  drawGarland(200, 400, 4, 22, 13, 8);
