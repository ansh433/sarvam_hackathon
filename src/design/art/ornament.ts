/** Original truck-art and matchbox ornament. Everything returns SVG text, for the app and for share cards. */

export const PAINT = {
  red: "#d9141e",
  pink: "#f0177a",
  yellow: "#ffd400",
  orange: "#ff7a00",
  green: "#0a8040",
  blue: "#1c2bd6",
  sky: "#19b5e6",
  cream: "#fff3d6",
  ink: "#1b0b2e",
} as const;

const round = (value: number) => Math.round(value * 10) / 10;
const pointAt = (cx: number, cy: number, radius: number, turn: number) => {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return `${round(cx + radius * Math.cos(angle))} ${round(cy + radius * Math.sin(angle))}`;
};
const repeat = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("");

export function drawSunburst(cx: number, cy: number, radius: number, rayCount: number, color: string): string {
  const rays = repeat(
    rayCount,
    (i) => `M${cx} ${cy}L${pointAt(cx, cy, radius, i / rayCount)}L${pointAt(cx, cy, radius, (i + 0.5) / rayCount)}z`,
  );
  return `<path class="sunburst" d="${rays}" fill="${color}"/>`;
}

export function drawStarburst(
  cx: number,
  cy: number,
  radius: number,
  pointCount: number,
  color: string,
  depth = 0.82,
): string {
  const points = repeat(
    pointCount * 2,
    (i) => `${i ? "L" : "M"}${pointAt(cx, cy, i % 2 ? radius * depth : radius, i / (pointCount * 2))}`,
  );
  return `<path d="${points}z" fill="${color}"/>`;
}

const drawPetalRing = (cx: number, cy: number, distance: number, petalRadius: number, count: number, color: string) =>
  repeat(count, (i) => {
    const [x, y] = pointAt(cx, cy, distance, i / count).split(" ");
    return `<circle cx="${x}" cy="${y}" r="${petalRadius}" fill="${color}"/>`;
  });

export function drawMarigold(cx: number, cy: number, radius: number, color: string = PAINT.orange): string {
  return (
    drawPetalRing(cx, cy, radius * 0.72, radius * 0.3, 11, color) +
    `<circle cx="${cx}" cy="${cy}" r="${radius * 0.76}" fill="${color}"/>` +
    drawPetalRing(cx, cy, radius * 0.44, radius * 0.2, 8, PAINT.yellow) +
    `<circle cx="${cx}" cy="${cy}" r="${radius * 0.4}" fill="${PAINT.yellow}"/><circle cx="${cx}" cy="${cy}" r="${radius * 0.2}" fill="${PAINT.red}"/>`
  );
}

/** A traffic light's lamp, painted as a flower in a 100 by 100 box. */
export function drawFlowerLamp(petals: string, heart: string): string {
  return (
    drawPetalRing(50, 50, 32, 14, 10, petals) +
    `<circle cx="50" cy="50" r="33" fill="${petals}"/>` +
    drawPetalRing(50, 50, 25, 3, 16, heart) +
    `<circle cx="50" cy="50" r="19" fill="${heart}"/>`
  );
}

/** Opens upward. Its base sits on x, y. */
export function drawLotus(x: number, y: number, scale: number, color: string = PAINT.pink): string {
  const petal = "M0 0C-15-16-13-40 0-54C13-40 15-16 0 0z";
  const layer = (angles: number[], fill: string, size: number) =>
    angles
      .map(
        (angle) =>
          `<path d="${petal}" transform="rotate(${angle}) scale(${size})" fill="${fill}" stroke="${PAINT.cream}" stroke-width="2.4"/>`,
      )
      .join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-52 2C-36-10-14-8 0 2C14-8 36-10 52 2C34 13 12 12 0 5C-12 12-34 13-52 2z" fill="${PAINT.green}"/>
    ${layer([-76, 76, -52, 52], color, 0.86)}${layer([-27, 27], "#ff6fb0", 0.98)}${layer([0], "#ffb1d3", 1.06)}</g>`;
}

/** Faces right and stands on x, y. Give a negative scaleX to face left. */
export function drawPeacock(x: number, y: number, scaleX: number, scaleY = Math.abs(scaleX)): string {
  const feather = (angle: number, length: number) =>
    `<g transform="translate(-14 -44) rotate(${angle})">
      <path d="M0 4C-11-${length * 0.5}-15-${length * 0.8} 0-${length}C15-${length * 0.8} 11-${length * 0.5} 0 4z" fill="${PAINT.green}" stroke="${PAINT.yellow}" stroke-width="2"/>
      <ellipse cy="-${length * 0.76}" rx="8.500" ry="11.500" fill="${PAINT.orange}"/><ellipse cy="-${length * 0.77}" rx="5.800" ry="8" fill="${PAINT.sky}"/><circle cy="-${length * 0.79}" r="3.400" fill="${PAINT.ink}"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${scaleX} ${scaleY})">
    ${[-118, -98, -78, -58, -38, -18].map((angle, i) => feather(angle, 92 + i * 4)).join("")}
    <path d="M-2 0v-16M12 0v-16M-8 0h12M6 0h12" stroke="${PAINT.orange}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-34-40C-30-10 22-4 32-34C38-54 22-66 26-88C28-100 42-100 42-112C40-126 20-126 14-110C6-88 4-74-10-66C-24-60-34-54-34-40z" fill="${PAINT.blue}" stroke="${PAINT.cream}" stroke-width="2.4"/>
    <path d="M-24-38C-14-54 10-52 20-38C8-20-14-20-24-38z" fill="${PAINT.sky}"/>
    ${[-14, -2, 10].map((cx) => `<circle cx="${cx}" cy="-38" r="4" fill="${PAINT.yellow}"/>`).join("")}
    <path d="M41-116l15 6-15 5z" fill="${PAINT.orange}"/><circle cx="31" cy="-113" r="5.500" fill="#fff"/><circle cx="32.500" cy="-113" r="2.900" fill="${PAINT.ink}"/>
    <path d="M24-122l-9-19M28-123l0-22M32-122l9-19" stroke="${PAINT.blue}" stroke-width="2.600"/>
    ${[
      [15, -143],
      [28, -147],
      [41, -143],
    ]
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="4.600" fill="${PAINT.pink}"/>`)
      .join("")}</g>`;
}

/** Strung between two points, sagging in the middle. */
export function drawGarland(
  x1: number,
  x2: number,
  y: number,
  sag: number,
  flowerCount: number,
  radius: number,
): string {
  const flower = (i: number) => {
    const along = i / (flowerCount - 1);
    const drop = 4 * sag * along * (1 - along);
    return drawMarigold(round(x1 + (x2 - x1) * along), round(y + drop), radius, i % 2 ? PAINT.yellow : PAINT.orange);
  };
  return repeat(flowerCount, flower);
}

export const FRAME_TILE = 24;

/** One repeat of the border: a lotus petal between two diamonds, with white dots like brushed enamel. */
const drawEdgeTile = () =>
  `<rect width="${FRAME_TILE}" height="${FRAME_TILE}" fill="${PAINT.red}"/>
  <path d="M0 22C2 8 8 4 12 3C16 4 22 8 24 22z" fill="${PAINT.yellow}"/><path d="M5 22C6 13 9 10 12 9C15 10 18 13 19 22z" fill="${PAINT.pink}"/><circle cx="12" cy="17" r="2.300" fill="#fff"/>
  <path d="M0 3l4 6-4 6zM24 3l-4 6 4 6z" fill="${PAINT.sky}"/>
  <path d="M0 0h${FRAME_TILE}v2.600H0z" fill="${PAINT.ink}"/><path d="M0 21.400h${FRAME_TILE}V24H0z" fill="${PAINT.blue}"/>`;

const drawCornerTile = () =>
  `<rect width="${FRAME_TILE}" height="${FRAME_TILE}" fill="${PAINT.blue}"/>${drawMarigold(12, 12, 10)}`;

/** A complete frame whose sides must be whole numbers of tiles. The middle stays empty. */
export function drawFrame(columns: number, rows: number): string {
  const width = columns * FRAME_TILE;
  const height = rows * FRAME_TILE;
  const side = (length: number, transform: string) =>
    `<g transform="${transform}">${repeat(length, (i) => `<g transform="translate(${(i + 1) * FRAME_TILE})">${drawEdgeTile()}</g>`)}</g>`;
  return (
    side(columns - 2, "") +
    side(columns - 2, `translate(${width} ${height}) rotate(180)`) +
    side(rows - 2, `translate(${width}) rotate(90)`) +
    side(rows - 2, `translate(0 ${height}) rotate(-90)`) +
    [
      [0, 0],
      [width - FRAME_TILE, 0],
      [0, height - FRAME_TILE],
      [width - FRAME_TILE, height - FRAME_TILE],
    ]
      .map(([x, y]) => `<g transform="translate(${x} ${y})">${drawCornerTile()}</g>`)
      .join("")
  );
}

const toCssUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " "))}")`;

/** The same paint, as images that stylesheets can repeat. */
export const ORNAMENT_CSS_VARIABLES: Record<string, string> = {
  "--frame": toCssUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72">${drawFrame(3, 3)}</svg>`),
  "--border-strip": toCssUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">${drawEdgeTile()}</svg>`),
};
