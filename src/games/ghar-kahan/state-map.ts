type StateTile = { name: string; column: number; row: number };

export const MAP_COLUMNS = 8;
export const MAP_ROWS = 7;

const tile = (name: string, column: number, row: number): StateTile => ({ name, column, row });

/** India as a grid of tiles, so small states are as easy to tap as big ones. */
export const STATES = {
  JK: tile("Jammu and Kashmir", 2, 0),
  LA: tile("Ladakh", 3, 0),
  PB: tile("Punjab", 2, 1),
  HP: tile("Himachal Pradesh", 3, 1),
  UK: tile("Uttarakhand", 4, 1),
  RJ: tile("Rajasthan", 1, 2),
  HR: tile("Haryana", 2, 2),
  DL: tile("Delhi", 3, 2),
  UP: tile("Uttar Pradesh", 4, 2),
  BR: tile("Bihar", 5, 2),
  SK: tile("Sikkim", 6, 2),
  AS: tile("Assam", 7, 2),
  AR: tile("Arunachal Pradesh", 8, 2),
  GJ: tile("Gujarat", 1, 3),
  MP: tile("Madhya Pradesh", 2, 3),
  CG: tile("Chhattisgarh", 3, 3),
  JH: tile("Jharkhand", 4, 3),
  WB: tile("West Bengal", 5, 3),
  ML: tile("Meghalaya", 7, 3),
  NL: tile("Nagaland", 8, 3),
  MH: tile("Maharashtra", 2, 4),
  TS: tile("Telangana", 3, 4),
  OD: tile("Odisha", 4, 4),
  TR: tile("Tripura", 7, 4),
  MN: tile("Manipur", 8, 4),
  GA: tile("Goa", 1, 5),
  KA: tile("Karnataka", 2, 5),
  AP: tile("Andhra Pradesh", 3, 5),
  MZ: tile("Mizoram", 8, 5),
  KL: tile("Kerala", 2, 6),
  TN: tile("Tamil Nadu", 3, 6),
} as const;

export type StateCode = keyof typeof STATES;
export const STATE_CODES = Object.keys(STATES) as [StateCode, ...StateCode[]];

export function tilesBetween(a: StateCode, b: StateCode): number {
  return Math.hypot(STATES[a].column - STATES[b].column, STATES[a].row - STATES[b].row);
}

export function findNearestState(candidates: StateCode[], target: StateCode): StateCode {
  return candidates.reduce((best, next) => (tilesBetween(next, target) < tilesBetween(best, target) ? next : best));
}
