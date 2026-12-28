import type { FoodId } from "../../games/dhaba-rush/dhaba-rush.types.ts";

/** Each food in a 64 by 64 box. */
export const FOOD_ART: Record<FoodId, string> = {
  chai: `<path d="M17 14h30l-5 44H22z" fill="#d9efF2"/><path d="M19 24h26l-4 32H23z" fill="#b8652a"/><path d="M19 24h26l-.7 6H19.700z" fill="#dc9a58"/><path d="M36 14h11l-5 44h-7z" fill="#0001"/><path d="M23 16l3 36M32 16v38" stroke="#fff8" stroke-width="2"/><path d="M27 10q-4-4 0-8M37 10q-4-4 0-8" stroke="#a99" stroke-width="2.500" fill="none"/>`,
  samosa: `<path d="M32 7C36 7 60 46 59 51s-10 7-27 7S6 56 5 51 28 7 32 7z" fill="#e39a35"/><path d="M32 7C36 7 60 46 59 51s-9 6-18 7C45 40 40 22 32 7z" fill="#b96d1c"/><path d="M10 50q12 5 26 3" stroke="#ffd384" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 24l-6 12M31 32l-4 10" stroke="#c57b22" stroke-width="2.500" stroke-linecap="round"/>`,
  roti: `<ellipse cx="32" cy="42" rx="28" ry="15" fill="#c98f4c"/><ellipse cx="32" cy="37" rx="28" ry="15" fill="#e2b06c"/><ellipse cx="32" cy="31" rx="28" ry="16" fill="#f6d59b"/><g fill="#b3702f"><ellipse cx="22" cy="27" rx="5" ry="2.600"/><ellipse cx="40" cy="34" rx="6" ry="3"/><ellipse cx="42" cy="23" rx="3" ry="1.600"/><ellipse cx="24" cy="38" rx="3" ry="1.600"/></g>`,
  lassi: `<path d="M15 14h34l-4 40q-13 8-26 0z" fill="#c8743a"/><path d="M36 14h13l-4 40q-5 3-11 4z" fill="#9c4f20"/><ellipse cx="32" cy="14" rx="18" ry="7" fill="#fff"/><ellipse cx="32" cy="13" rx="12" ry="4" fill="#fff0cf"/><path d="M26 12l5 2M34 11l4 2" stroke="#3d9b35" stroke-width="2.500"/><path d="M17 30h30" stroke="#ffd9a8" stroke-width="3"/>`,
  dosa: `<ellipse cx="32" cy="48" rx="30" ry="10" fill="#4d9b2f"/><path d="M4 40C10 28 50 14 60 20c4 6-2 18-8 21-16 8-40 13-46 7-3-2-3-5-2-8z" fill="#e8a347"/><path d="M4 40c-1 5 0 9 6 10 14 1 32-4 42-9 6-3 12-15 8-21 0 8-6 13-14 16-14 6-34 11-42 4z" fill="#bf7422"/><path d="M14 36c12-8 24-12 36-14" stroke="#ffd995" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  idli: `<ellipse cx="32" cy="48" rx="30" ry="10" fill="#4d9b2f"/><ellipse cx="22" cy="42" rx="16" ry="10" fill="#d9d2c4"/><ellipse cx="22" cy="38" rx="16" ry="9" fill="#fff"/><ellipse cx="43" cy="42" rx="16" ry="10" fill="#d9d2c4"/><ellipse cx="43" cy="38" rx="16" ry="9" fill="#fff"/><ellipse cx="32" cy="30" rx="16" ry="10" fill="#e6dfd2"/><ellipse cx="32" cy="26" rx="16" ry="9" fill="#fffdf6"/>`,
};

export function placeFoodCutout(food: FoodId, x: number, y: number, scale: number, turn: number): string {
  const drawing = FOOD_ART[food];
  return `<g transform="translate(${x} ${y}) rotate(${turn} ${32 * scale} ${32 * scale}) scale(${scale})"><g stroke="#fff" stroke-width="6" stroke-linejoin="round">${drawing}</g>${drawing}</g>`;
}
