export const STARTING_RATING = 1000;

/** The most one duel can move a rating. */
const MAX_CHANGE = 32;

/** Standard Elo: beating a stronger player is worth more. The rival's change is the exact opposite. */
export function calculateRatingChange(rating: number, rivalRating: number, outcome: "win" | "draw" | "loss"): number {
  const expectedScore = 1 / (1 + 10 ** ((rivalRating - rating) / 400));
  const actualScore = { win: 1, draw: 0.5, loss: 0 }[outcome];
  return Math.round(MAX_CHANGE * (actualScore - expectedScore));
}
