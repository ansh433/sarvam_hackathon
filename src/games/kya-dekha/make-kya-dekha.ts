import { z } from "zod";
import type { TimedMove } from "../game.ts";
import { pickRandom, randomBetween, saveChallenge } from "../save-challenge.ts";
import { listDetails } from "./details.ts";
import { LOOKALIKE_COUNT } from "./kya-dekha.game.ts";
import {
  COLORS,
  type DescribeMove,
  GROUND_THINGS,
  type Picture,
  type PictureStep,
  PLACES,
  type PlacedThing,
  SKY_THINGS,
  type Spot,
  type Thing,
} from "./kya-dekha.types.ts";

/**
 * Makes new Kya Dekha? challenges: node src/games/kya-dekha/make-kya-dekha.ts 5
 * It's plain code, so it's free.
 */
const PICTURES_PER_CHALLENGE = 3;
const COLORED_THINGS: Thing[] = ["kite", "balloon", "auto", "bus", "bicycle", "umbrella"];
/** Big things stay alone, so every picture has room. */
const LONELY_THINGS: Thing[] = ["sun", "elephant", "bus", "auto"];

const challengeCount = z.coerce
  .number()
  .int()
  .min(1)
  .parse(process.argv[2] ?? 1);
for (let i = 0; i < challengeCount; i++) {
  const steps = pickRandom(PLACES, PICTURES_PER_CHALLENGE).map((place): PictureStep => {
    const picture = makePicture(place);
    return { picture, lookalikes: makeLookalikes(picture) };
  });
  console.log(`Saved ${await saveChallenge("kya-dekha", steps, steps.map(makePracticeDescription))}`);
}

function makePicture(place: Picture["place"]): Picture {
  const sky = pickRandom(SKY_THINGS, 2).map((thing, i) => placeThing(thing, i ? "sky-right" : "sky-left"));
  const spots: Spot[] = ["left", "middle", "right"];
  const ground = pickRandom(GROUND_THINGS, 3).map((thing, i) => placeThing(thing, spots[i]!));
  const things = [...sky, ...ground];
  // Too few colours or numbers leaves nothing for a lookalike to change.
  const isRichEnough = things.filter(({ color }) => color).length >= 2 && things.some(({ count }) => count > 1);
  return isRichEnough ? { place, things } : makePicture(place);
}

function placeThing(thing: Thing, spot: Spot): PlacedThing {
  return {
    thing,
    spot,
    count: LONELY_THINGS.includes(thing) || Math.random() < 0.5 ? 1 : randomBetween(2, 3),
    color: COLORED_THINGS.includes(thing) ? pickRandom(COLORS, 1)[0]! : null,
  };
}

/** One with another colour, one with another number, and one with two things swapped. */
function makeLookalikes(picture: Picture): Picture[] {
  const change = (index: number, changes: Partial<PlacedThing>): Picture => ({
    ...picture,
    things: picture.things.map((placed, i) => (i === index ? { ...placed, ...changes } : placed)),
  });
  const pickIndex = (isWanted: (placed: PlacedThing) => boolean) =>
    pickRandom(
      picture.things.flatMap((placed, i) => (isWanted(placed) ? [i] : [])),
      1,
    )[0]!;

  const colored = pickIndex(({ color }) => color !== null);
  const otherColor = pickRandom(
    COLORS.filter((color) => color !== picture.things[colored]!.color),
    1,
  )[0]!;
  const several = pickIndex(({ count }) => count > 1);
  const otherCount = picture.things[several]!.count === 2 ? 3 : 2;
  const [, , left, middle, right] = picture.things;
  const swapped: Picture = {
    ...picture,
    things: [...picture.things.slice(0, 2), { ...right!, spot: "left" }, middle!, { ...left!, spot: "right" }],
  };
  const lookalikes = [change(colored, { color: otherColor }), change(several, { count: otherCount }), swapped];
  return pickRandom(lookalikes, LOOKALIKE_COUNT);
}

/** Names most things but forgets about half of the rest. */
function makePracticeDescription({ picture }: PictureStep): TimedMove<DescribeMove>[] {
  const saidDetailIds = listDetails(picture)
    .filter(({ kind }) => Math.random() < (kind === "thing" || kind === "place" ? 0.85 : 0.45))
    .map(({ id }) => id);
  return [{ move: { saidDetailIds, isDailyLimitReached: false }, elapsedMs: randomBetween(24_000, 38_000) }];
}
