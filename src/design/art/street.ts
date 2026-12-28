import { drawMarigold, PAINT } from "./ornament.ts";

/** A bazaar in many scripts, because that is what the games teach people to hear. 800 by 230. */
const SHOPS = [
  { sign: "चाय", wall: "#f79ac0", board: PAINT.green, cloth: PAINT.yellow },
  { sign: "தோசை", wall: "#ffc46b", board: PAINT.blue, cloth: PAINT.red },
  { sign: "ਲੱਸੀ", wall: "#7fd6ee", board: PAINT.pink, cloth: PAINT.orange },
  { sign: "মিষ্টি", wall: "#ffd9a0", board: PAINT.red, cloth: PAINT.green },
  { sign: "బిర్యానీ", wall: "#c9a5f2", board: PAINT.orange, cloth: PAINT.pink },
];
const SHOP_WIDTH = 160;

export const STREET_ART =
  SHOPS.map((shop, i) => drawShop(shop, i * SHOP_WIDTH, i % 2 ? 0 : 22)).join("") +
  `<path d="M0 196h800v34H0z" fill="${PAINT.ink}"/><path d="M0 192h800v6H0z" fill="${PAINT.cream}"/>
   <path d="M0 214h800" stroke="${PAINT.yellow}" stroke-width="4" stroke-dasharray="26 20"/>`;

function drawShop(shop: (typeof SHOPS)[number], x: number, top: number): string {
  const window = (left: number) =>
    `<path d="M${left} ${top + 62}v-20q15-20 30 0v20z" fill="${PAINT.ink}"/><path d="M${left + 5} ${top + 62}v-17q10-13 20 0v17z" fill="${PAINT.yellow}"/><path d="M${left - 4} ${top + 62}h38v5h-38z" fill="${PAINT.cream}"/>`;
  const stripes = Array.from({ length: 8 }, (_, i) => {
    const fill = i % 2 ? PAINT.cream : shop.cloth;
    return `<path d="M${i * 20} 112h20v18q-10 12-20 0z" fill="${fill}"/>`;
  }).join("");
  return `<g transform="translate(${x})">
    <path d="M0 ${top + 16}h160v200H0z" fill="${shop.wall}"/>
    <path d="M-2 ${top + 10}h164v8H-2z" fill="${PAINT.cream}"/>${[14, 47, 80, 113, 146].map((cx) => `<path d="M${cx - 9} ${top + 11}q9-18 18 0z" fill="${shop.board}"/>`).join("")}
    ${window(20)}${window(65)}${window(110)}
    <path d="M10 128h140v66H10z" fill="${PAINT.ink}"/>
    ${[26, 54, 82, 110, 138].map((cx, i) => drawMarigold(cx, 176, 11, i % 2 ? PAINT.pink : PAINT.orange)).join("")}
    <rect x="6" y="${76}" width="148" height="36" rx="5" fill="${shop.board}" stroke="${PAINT.cream}" stroke-width="3"/>
    <text x="80" y="103" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="26" fill="#fff">${shop.sign}</text>
    ${stripes}</g>`;
}

/** An auto, facing right, in a 120 by 92 box. */
export const AUTO_ART = `
  <path d="M10 74V40Q12 12 40 10h40q14 0 20 22l8 20q8 4 8 14v8z" fill="${PAINT.green}"/>
  <path d="M8 42Q10 6 42 5h38q16 0 22 26z" fill="${PAINT.yellow}"/>
  <path d="M34 40V20h22v20zM62 40V20h16q8 2 12 20z" fill="#bfeaf7"/><path d="M34 42h24v24H34z" fill="${PAINT.ink}"/>
  <circle cx="74" cy="31" r="8" fill="#a86638"/><path d="M65 28q9-13 18 0z" fill="${PAINT.ink}"/><path d="M64 44q10-10 20 0v8H64z" fill="${PAINT.orange}"/>
  <path d="M6 66h110v8H6z" fill="${PAINT.red}"/>${[14, 28, 42, 56, 70, 84, 98].map((cx) => `<circle cx="${cx}" cy="70" r="2.600" fill="${PAINT.yellow}"/>`).join("")}
  <circle cx="110" cy="58" r="5" fill="#fff6b8"/>${drawMarigold(20, 54, 9)}
  ${[28, 98].map((cx) => `<circle cx="${cx}" cy="78" r="12" fill="${PAINT.ink}"/><circle cx="${cx}" cy="78" r="5.500" fill="${PAINT.cream}"/>`).join("")}`;

/** Lemon and chillies on a thread, hung for luck. 60 by 130. */
export const NIMBU_MIRCHI_ART = `
  <path d="M30 0v122" stroke="${PAINT.ink}" stroke-width="2.500"/>
  ${[24, 36, 48, 60].map((y, i) => `<path d="M30 ${y}q${i % 2 ? 22 : -22} -4 ${i % 2 ? 26 : -26} 20q${i % 2 ? -18 : 18} 0 ${i % 2 ? -26 : 26} -12z" fill="${PAINT.green}" stroke="#fff" stroke-width="2"/>`).join("")}
  <ellipse cx="30" cy="92" rx="17" ry="21" fill="${PAINT.yellow}" stroke="#fff" stroke-width="2.500"/><path d="M22 82q-4 9 0 18" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <circle cx="30" cy="120" r="6" fill="${PAINT.ink}"/>`;
