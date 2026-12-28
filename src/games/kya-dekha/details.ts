import { splitWords } from "../spoken-words.ts";
import { COLORS, type Detail, type DetailKind, type Picture, PLACES, type Thing } from "./kya-dekha.types.ts";
import { COLOR_WORDS, COUNT_WORDS, PLACE_WORDS, POSITION_OF_SPOT, POSITION_WORDS, THING_WORDS } from "./vocabulary.ts";

const makeDetail = (kind: DetailKind, about: string, value: string, label: string): Detail => ({
  id: `${kind}:${about}:${value}`,
  kind,
  label,
});

/** Everything worth saying about a picture. It follows from how the picture was built, so nothing here is an opinion. */
export function listDetails({ place, things }: Picture): Detail[] {
  const details = [makeDetail("place", "place", place, `It's ${PLACE_WORDS[place].name}`)];
  for (const { thing, spot, color, count } of things) {
    const { name, plural } = THING_WORDS[thing];
    const subject = count > 1 ? `The ${plural} are` : `The ${name} is`;
    details.push(
      makeDetail(
        "thing",
        thing,
        "seen",
        count > 1 ? `There are ${plural}` : `There's ${/^[aeu]/.test(name) ? "an" : "a"} ${name}`,
      ),
    );
    if (count > 1) details.push(makeDetail("count", thing, String(count), `There are ${count} ${plural}`));
    if (color) details.push(makeDetail("color", thing, color, `${subject} ${color}`));
    const position = POSITION_OF_SPOT[spot];
    const isInSky = spot.startsWith("sky");
    if (!isInSky)
      details.push(
        makeDetail(
          "position",
          thing,
          position,
          `${subject} ${position === "middle" ? "in the middle" : `on the ${position}`}`,
        ),
      );
  }
  return details;
}

/** Finds the details someone said, using only fixed word lists. The same words always give the same answer. */
export function findSaidDetails(picture: Picture, transcript: string): string[] {
  const spoken = readDescription(transcript);
  return listDetails(picture)
    .map(({ id }) => id)
    .filter((id) => spoken.has(id));
}

type Mention = { index: number; clause: number };
type ThingMention = Mention & { thing: Thing };

/** A comma or an "and" starts a new thought: "a dog on the left, a cow on the right". */
const CLAUSE_BREAK = /[,.;!?।|\n]+|\s(?:and|aur|with|और)\s/giu;
/** How much further away a word in another thought counts as being. */
const CLAUSE_DISTANCE = 4;
const FARTHEST = 9;
/** Below this, "do" (two) would also match "dog". */
const SHORTEST_WORD_WITH_ENDINGS = 4;

const isWord = (spoken: string, words: string[]) =>
  words.some((word) => spoken === word || (word.length >= SHORTEST_WORD_WITH_ENDINGS && spoken.startsWith(word)));

/** Every claim in a description, as detail ids. True or false isn't decided here. */
function readDescription(transcript: string): Set<string> {
  const clauses = transcript.split(CLAUSE_BREAK).map(splitWords);
  const words = clauses.flatMap((clauseWords, clause) => clauseWords.map((word) => ({ word, clause })));
  const mentionsOf = (accepted: string[]): Mention[] =>
    words.flatMap(({ word, clause }, index) => (isWord(word, accepted.map(normalize)) ? [{ index, clause }] : []));

  const thingMentions: ThingMention[] = (Object.keys(THING_WORDS) as Thing[]).flatMap((thing) =>
    mentionsOf(THING_WORDS[thing].words).map((mention) => ({ ...mention, thing })),
  );
  const claims = new Set<string>(thingMentions.map(({ thing }) => `thing:${thing}:seen`));
  for (const place of PLACES) if (mentionsOf(PLACE_WORDS[place].words).length > 0) claims.add(`place:place:${place}`);

  // "Red auto" and "two dogs", but "the dog on the left".
  addClaims(
    "color",
    COLORS.map((color) => [color, COLOR_WORDS[color]]),
    "next",
  );
  addClaims("count", Object.entries(COUNT_WORDS), "next");
  addClaims("position", Object.entries(POSITION_WORDS), "previous");
  return claims;

  /** Each colour, number or place belongs to the nearest thing. When someone corrects themselves, the last one counts. */
  function addClaims(kind: DetailKind, valueWords: [string, string[]][], tieGoesTo: "next" | "previous"): void {
    const mentions = valueWords
      .flatMap(([value, accepted]) => mentionsOf(accepted).map((mention) => ({ ...mention, value })))
      .sort((a, b) => a.index - b.index);
    const valueByThing = new Map<Thing, string>();
    for (const mention of mentions) {
      const thing = findNearestThing(mention, thingMentions, tieGoesTo);
      if (thing) valueByThing.set(thing, mention.value);
    }
    for (const [thing, value] of valueByThing) claims.add(`${kind}:${thing}:${value}`);
  }
}

const normalize = (word: string) => word.normalize("NFC");

function findNearestThing(from: Mention, thingMentions: ThingMention[], tieGoesTo: "next" | "previous"): Thing | null {
  const measured = thingMentions
    .map(({ thing, index, clause }) => {
      const isPreferredSide = tieGoesTo === "next" ? index > from.index : index < from.index;
      const distance = Math.abs(index - from.index) + Math.abs(clause - from.clause) * CLAUSE_DISTANCE;
      return { thing, distance: isPreferredSide ? distance : distance + 0.5 };
    })
    .sort((a, b) => a.distance - b.distance);
  const nearest = measured[0];
  return nearest && nearest.distance <= FARTHEST ? nearest.thing : null;
}
