import type { Color, Picture, Place, PlacedThing, Spot, Thing } from "../../games/kya-dekha/kya-dekha.types.ts";
import { placeCutout } from "./bust.ts";
import { PLAYER_LOOKS } from "./characters.ts";
import { drawGarland, drawMarigold, drawStarburst, drawSunburst, PAINT } from "./ornament.ts";

/** The pictures players describe, in a 400 by 400 box. Colours are kept far apart, so nobody argues about them. */
const COLOR_PAINT: Record<Color, string> = {
  red: "#e0141f",
  blue: "#2440e0",
  green: "#12a04a",
  yellow: "#ffd400",
  pink: "#ff5fae",
};
const { ink, cream } = PAINT;
const LINE = `stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const wheel = (x: number, y: number, radius: number) =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${ink}"/><circle cx="${x}" cy="${y}" r="${radius * 0.45}" fill="${cream}"/>`;
const eye = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.400" fill="${ink}"/>`;

const SKY = "#8fdcf2";
const PLACE_ART: Record<Place, string> = {
  beach: `<path d="M0 0h400v400H0z" fill="${SKY}"/><path d="M0 170h400v90H0z" fill="#1590c9"/>
    <path d="M0 196q20-12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M0 246q25-16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V400H0z" fill="#ffd98a" stroke="#fff" stroke-width="6"/>
    <path d="M176 172l10 16h40l12-16zM204 168v-42l28 36z" fill="${cream}" ${LINE}/>`,
  market: `<path d="M0 0h400v400H0z" fill="#ffd9a0"/>
    ${["#f79ac0", "#7fd6ee", "#c9a5f2", "#ffb65c"]
      .map(
        (wall, i) => `<g transform="translate(${i * 100} 0)"><path d="M0 116h100v130H0z" fill="${wall}" ${LINE}/>
        <path d="M16 190h68v56H16z" fill="${ink}"/><rect x="10" y="128" width="80" height="26" rx="5" fill="${cream}" ${LINE}/>
        <path d="M22 141h56" stroke="${PAINT.orange}" stroke-width="7" stroke-dasharray="11 6"/>
        ${[0, 1, 2, 3, 4].map((stripe) => `<path d="M${stripe * 20} 164h20v18q-10 12-20 0z" fill="${stripe % 2 ? cream : PAINT.orange}"/>`).join("")}</g>`,
      )
      .join("")}
    <path d="M0 244h400v156H0z" fill="#b98a6a"/><path d="M0 244h400v10H0z" fill="${cream}"/>`,
  village: `<path d="M0 0h400v400H0z" fill="${SKY}"/><path d="M0 200q100-60 200-20t200-10v230H0z" fill="#8fd14f"/>
    <path d="M0 246h400v154H0z" fill="#6fb93a"/>
    ${[262, 392].map((y) => `<path d="M0 ${y}h400" stroke="#58a02b" stroke-width="5" stroke-dasharray="16 14"/>`).join("")}
    ${[150, 250]
      .map(
        (x) =>
          `<path d="M${x - 34} 186h68v52h-68z" fill="#e2a066" ${LINE}/><path d="M${x - 48} 190l48-46 48 46z" fill="#c07a2c" ${LINE}/><path d="M${x - 9} 206h18v32h-18z" fill="${ink}"/>`,
      )
      .join("")}`,
  hills: `<path d="M0 0h400v400H0z" fill="${SKY}"/><path d="M-20 260L90 100l80 116 70-140 90 128 40-54 70 110z" fill="#7d6bb8" ${LINE}/>
    <path d="M90 100l-27 40 18-6 12 12 12-10 14 8zM240 76l-28 56 20-10 12 14 14-12 16 8z" fill="#fff" ${LINE}/>
    <path d="M0 246q100-24 200 0t200 0v154H0z" fill="#a5cf8b"/>`,
};

/** Sky things sit around their middle and ground things stand on theirs. Each is about 100 wide. */
const drawThing: Record<Thing, (paint: string) => string> = {
  sun: () => `${drawStarburst(0, 0, 46, 16, PAINT.orange, 0.74)}<circle r="29" fill="${PAINT.yellow}" ${LINE}/>`,
  kite: (paint) =>
    `<path d="M0 34q18 16 2 30t8 26" fill="none" ${LINE}/><path d="M0-44L34-4 0 36-34-4z" fill="${paint}" ${LINE}/><path d="M0-44V36M-34-4H34" ${LINE}/>`,
  balloon: (paint) =>
    `<path d="M0 34q-12 20 2 34t-2 24" fill="none" ${LINE}/><path d="M0 34l-8 11H8z" fill="${paint}" ${LINE}/><ellipse rx="30" ry="37" cy="-2" fill="${paint}" ${LINE}/><path d="M-14-20q4-10 12-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  bird: () =>
    `<path d="M-46-6L-22-4-30 14z" fill="${ink}"/><ellipse rx="32" ry="19" fill="#5b4a8a" ${LINE}/><circle cx="29" cy="-13" r="13" fill="#5b4a8a" ${LINE}/><path d="M41-16l17 5-17 6z" fill="${PAINT.orange}" ${LINE}/><path d="M-10-4q6-42 34-46-2 30-14 48z" fill="#8a76c8" ${LINE}/>${eye(31, -16)}`,
  cow: () =>
    `<path d="M-52-54q-10 14-4 30" fill="none" ${LINE}/><path d="M-40-22h12V0h-12zM16-22h12V0H16z" fill="${cream}" ${LINE}/><rect x="-52" y="-64" width="84" height="44" rx="18" fill="${cream}" ${LINE}/>
     <path d="M-36-62q18-4 20 12t-18 12-2-24zM2-40q16-8 18 6t-16 12z" fill="#8a4b2a"/><path d="M28-84q-8-12 0-18M50-84q10-10 4-18" fill="none" ${LINE}/>
     <path d="M20-78l-12 6 12 6zM58-78l12 6-12 6z" fill="#f0b9a0" ${LINE}/><rect x="20" y="-86" width="38" height="44" rx="15" fill="${cream}" ${LINE}/><ellipse cx="39" cy="-49" rx="17" ry="10" fill="#f0b9a0" ${LINE}/>${eye(31, -68)}${eye(47, -68)}`,
  dog: () =>
    `<path d="M-38-38q-20-10-14-28" fill="none" stroke="#c98235" stroke-width="10" stroke-linecap="round"/><path d="M-34-20h11V0h-11zM8-20h11V0H8z" fill="#c98235" ${LINE}/><rect x="-42" y="-48" width="66" height="32" rx="15" fill="#c98235" ${LINE}/>
     <circle cx="28" cy="-56" r="21" fill="#c98235" ${LINE}/><path d="M12-72q-14 8-8 28 12-2 14-18zM44-72q14 8 8 28-12-2-14-18z" fill="#8a4b2a" ${LINE}/><ellipse cx="28" cy="-47" rx="10" ry="7" fill="${cream}"/><circle cx="28" cy="-51" r="4" fill="${ink}"/>${eye(20, -61)}${eye(36, -61)}`,
  elephant: () =>
    `<path d="M-46-28h20V0h-20zM4-28h20V0H4z" fill="#8f9bb0" ${LINE}/><path d="M-60-44q0-46 46-46h24q30 0 30 40v16q0 12-14 12h-72q-14 0-14-22z" fill="#a9b4c6" ${LINE}/>
     <path d="M34-84q28 0 28 34 0 34 8 44-16 8-24-6-8-16-6-36z" fill="#a9b4c6" ${LINE}/><path d="M6-86q30-10 30 22 0 26-20 24-22-4-20-28z" fill="#8f9bb0" ${LINE}/><path d="M-36-90h40v26h-40z" fill="${PAINT.pink}" ${LINE}/>${drawMarigold(-16, -77, 9)}${eye(47, -62)}`,
  auto: (paint) =>
    `<path d="M-48-14v-34h96l10 20v14z" fill="${paint}" ${LINE}/><path d="M-48-48q2-40 34-40h34q18 0 28 40z" fill="${paint}" ${LINE}/><path d="M-34-50v-24h28v24zM4-50v-24h16q10 4 14 24z" fill="#dff6fd" ${LINE}/><path d="M-34-44h26v28h-26z" fill="${ink}"/><circle cx="50" cy="-28" r="6" fill="${cream}"/>${wheel(-28, -11, 13)}${wheel(36, -11, 13)}`,
  bus: (paint) =>
    `<rect x="-60" y="-86" width="120" height="74" rx="12" fill="${paint}" ${LINE}/><path d="M-60-36H60" stroke="${cream}" stroke-width="6"/>${[-50, -22, 6].map((x) => `<rect x="${x}" y="-74" width="22" height="26" rx="4" fill="#dff6fd" ${LINE}/>`).join("")}<rect x="34" y="-74" width="18" height="56" rx="4" fill="#dff6fd" ${LINE}/>${wheel(-32, -12, 14)}${wheel(24, -12, 14)}`,
  bicycle: (paint) =>
    `${[-30, 30].map((x) => `<circle cx="${x}" cy="-22" r="20" fill="none" ${LINE}/><path d="M${x - 20}-22h40M${x}-42v40" stroke="${ink}" stroke-width="1.500"/>`).join("")}<path d="M-30-22l18-34h34l-24 34zM-12-56l10 34M22-56l8 34" fill="none" stroke="${ink}" stroke-width="12" stroke-linejoin="round"/><path d="M-30-22l18-34h34l-24 34zM-12-56l10 34M22-56l8 34" fill="none" stroke="${paint}" stroke-width="7" stroke-linejoin="round"/><path d="M-24-62h22M20-58l-3-12h16" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
  umbrella: (paint) =>
    `<path d="M0-90V-8q0 12 12 8" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M-54-48q4-48 54-50 50 2 54 50-9-12-18 0-9-12-18 0-9-12-18 0-9-12-18 0-9-12-18 0-9-12-18 0z" fill="${paint}" ${LINE}/><path d="M0-98q-16 20-18 50M0-98q16 20 18 50" fill="none" stroke="${ink}" stroke-width="3"/>`,
  tree: () =>
    `<path d="M-8 0q6-46-2-84h16q-4 40 6 84z" fill="#a8683a" ${LINE}/>${[-158, -118, -62, -22, 14, 166].map((turn) => `<path d="M0-86q26-20 54 4-30-6-54 8z" transform="rotate(${turn} 0 -86)" fill="#12833a" ${LINE}/>`).join("")}<circle cx="-7" cy="-78" r="7" fill="#7a4420" ${LINE}/><circle cx="8" cy="-77" r="7" fill="#7a4420" ${LINE}/>`,
};

/** The middle of each spot in the picture, also used to pin ticks on it. */
export const SPOT_CENTERS: Record<Spot, { x: number; y: number }> = {
  "sky-left": { x: 84, y: 66 },
  "sky-right": { x: 314, y: 66 },
  left: { x: 72, y: 376 },
  middle: { x: 200, y: 312 },
  right: { x: 328, y: 376 },
};
/** Where each one stands when there are several, as steps from the middle of the spot. */
const GROUPS: Record<number, { scale: number; steps: [x: number, y: number][] }> = {
  1: { scale: 1.08, steps: [[0, 0]] },
  2: {
    scale: 0.68,
    steps: [
      [-32, -26],
      [32, 0],
    ],
  },
  3: {
    scale: 0.58,
    steps: [
      [0, -54],
      [-34, 0],
      [34, 0],
    ],
  },
  4: {
    scale: 0.52,
    steps: [
      [-32, -52],
      [32, -52],
      [-32, 0],
      [32, 0],
    ],
  },
};

function drawPlacedThing({ thing, spot, count, color }: PlacedThing): string {
  const center = SPOT_CENTERS[spot];
  const { scale, steps } = GROUPS[count]!;
  const art = drawThing[thing](color ? COLOR_PAINT[color] : cream);
  const isInSky = spot.startsWith("sky");
  const rise = isInSky && count === 3 ? 24 : 0;
  return steps
    .map(([x, y]) => `<g transform="translate(${center.x + x} ${center.y + y + rise}) scale(${scale})">${art}</g>`)
    .join("");
}

/** Farther things first, so nearer ones stand in front. */
export const drawPicture = ({ place, things }: Picture): string =>
  PLACE_ART[place] +
  [...things]
    .sort((a, b) => SPOT_CENTERS[a.spot].y - SPOT_CENTERS[b.spot].y)
    .map(drawPlacedThing)
    .join("");

const COVER_PICTURE: Picture = {
  place: "beach",
  things: [
    { thing: "kite", spot: "sky-left", count: 1, color: "red" },
    { thing: "sun", spot: "sky-right", count: 1, color: null },
    { thing: "cow", spot: "left", count: 1, color: null },
    { thing: "umbrella", spot: "right", count: 1, color: "yellow" },
  ],
};

export const PICTURE_SCENE =
  `<rect width="400" height="240" fill="#e0531f"/>` +
  drawSunburst(200, 128, 420, 20, "#ee6a35") +
  drawStarburst(120, 134, 112, 22, PAINT.blue, 0.88) +
  drawStarburst(120, 134, 96, 22, PAINT.yellow, 0.88) +
  placeCutout(PLAYER_LOOKS.zoya, 42, 54, 1.32) +
  `<g transform="translate(218 40) rotate(5)"><rect x="-9" y="-9" width="174" height="174" rx="8" fill="#fff" stroke="${ink}" stroke-width="5"/>
    <svg width="156" height="156" viewBox="0 0 400 400">${drawPicture(COVER_PICTURE)}</svg></g>` +
  drawGarland(0, 200, 4, 22, 13, 8) +
  drawGarland(200, 400, 4, 22, 13, 8);
