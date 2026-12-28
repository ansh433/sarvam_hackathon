const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Daily challenges change at midnight in India, whatever the server's own time zone. */
export function getIndiaDay(nowMs: number): string {
  return new Date(nowMs + INDIA_OFFSET_MS).toISOString().slice(0, 10);
}

export function countIndiaDaysSinceEpoch(nowMs: number): number {
  return Math.floor((nowMs + INDIA_OFFSET_MS) / DAY_MS);
}

export function getPreviousDay(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);
}
