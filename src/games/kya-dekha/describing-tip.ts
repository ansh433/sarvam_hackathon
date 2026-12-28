import type { Detail, DetailKind } from "./kya-dekha.types.ts";

/** The order a good description goes in: the whole, then what's in it, then where, then the small things. */
const TIPS: { kind: DetailKind; tip: string }[] = [
  { kind: "place", tip: 'Start with the big picture. One line, like "It\'s a beach", tells people where to stand.' },
  { kind: "thing", tip: "Name everything first, then go back and describe each one." },
  { kind: "position", tip: 'Say where. "On the left there\'s..." lets people build the picture as you talk.' },
  { kind: "count", tip: "Count them out loud. Two dogs and three dogs are different pictures." },
  { kind: "color", tip: "Add the colour each time you name a thing. It costs one word." },
];

/** One thing to try next time: the first step of the method that the player skipped most of. */
export function pickDescribingTip(details: Detail[], saidDetailIds: string[]): string {
  const skipped = TIPS.find(({ kind }) => {
    const ofKind = details.filter((detail) => detail.kind === kind);
    const saidCount = ofKind.filter(({ id }) => saidDetailIds.includes(id)).length;
    return saidCount < ofKind.length / 2 || (kind === "place" && saidCount === 0);
  });
  return skipped?.tip ?? "That's how it's done: the place, the things, where they are, then the details.";
}
