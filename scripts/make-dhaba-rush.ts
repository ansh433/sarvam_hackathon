import { z } from "zod";
import { CUSTOMER_LOOKS } from "../src/art/characters.ts";
import { FOOD_IDS, type DhabaMove, type DhabaOrder, type Plate } from "../src/games/dhaba-rush/dhaba-rush.types.ts";
import type { TimedMove } from "../src/games/game.ts";
import { LANGUAGE_CODES, LANGUAGE_NAMES, type LanguageCode } from "../src/games/languages.ts";
import { llm } from "../src/server/sarvam/llm.ts";
import { VOICES } from "../src/server/sarvam/sarvam.config.ts";
import { stt } from "../src/server/sarvam/stt.ts";
import { tts } from "../src/server/sarvam/tts.ts";
import { pickRandom, randomBetween, saveChallenge, saveClip } from "./save-challenge.ts";

/**
 * Makes new Dhaba Rush challenges: node scripts/make-dhaba-rush.ts 5
 *
 * The code picks the plate, so the answer is never an AI's opinion. Sarvam 105B only words the
 * order and Bulbul speaks it. Then Saaras listens to the recording and 105B counts the food from
 * that transcript alone. An order is kept only when the count matches the plate it started from.
 */
const FOODS_BY_ORDER = [2, 2, 3, 4];
const MAX_COUNT = 4;
const TRIES_PER_ORDER = 4;

const wordingSchema = z.object({
  spokenText: z.string().min(1).max(300),
  englishText: z.string().min(1).max(300),
  romanNumbers: z.array(z.string()).length(MAX_COUNT),
});
const countedPlateSchema = z.object(
  Object.fromEntries(FOOD_IDS.map((food) => [food, z.number().int().min(0)])) as Record<
    (typeof FOOD_IDS)[number],
    z.ZodNumber
  >,
);

const challengeCount = z.coerce.number().int().min(1).parse(process.argv[2] ?? 1);
for (let i = 0; i < challengeCount; i++) {
  const languages: LanguageCode[] = ["hi-IN", ...pickRandom(LANGUAGE_CODES.filter((code) => code !== "hi-IN"), 3)];
  const orders: DhabaOrder[] = [];
  for (const [index, language] of languages.entries()) orders.push(await makeOrder(language, FOODS_BY_ORDER[index]!));
  console.log(`Saved ${await saveChallenge("dhaba-rush", orders, orders.map(makePracticeServing))}`);
}

async function makeOrder(language: LanguageCode, foodCount: number): Promise<DhabaOrder> {
  for (let attempt = 1; attempt <= TRIES_PER_ORDER; attempt++) {
    const plate: Plate = Object.fromEntries(pickRandom(FOOD_IDS, foodCount).map((food) => [food, randomBetween(1, MAX_COUNT)]));
    const { spokenText, englishText, romanNumbers } = await wordOrder(plate, language);
    const mp3 = await tts.speak({ text: spokenText, language, voice: pickRandom(VOICES[language].customers, 1)[0]!, pace: 1.05 });
    const { transcript } = await stt.listen(mp3);
    const heardPlate = await countFood(transcript, language);
    if (FOOD_IDS.every((food) => heardPlate[food] === (plate[food] ?? 0))) {
      return {
        clip: await saveClip(mp3),
        language,
        customer: pickRandom(Object.keys(CUSTOMER_LOOKS), 1)[0]!,
        plate,
        spokenText,
        englishText,
        numberHints: romanNumbers.map((word, i) => `${word} ${i + 1}`),
      };
    }
    console.log(`${LANGUAGE_NAMES[language]} order ${attempt} was heard differently, trying another.`);
  }
  throw new Error(`No clear ${LANGUAGE_NAMES[language]} order after ${TRIES_PER_ORDER} tries`);
}

function wordOrder(plate: Plate, language: LanguageCode) {
  return llm.generate({
    instructions:
      "You write one short line that a hungry customer shouts at an Indian roadside dhaba. " +
      "Sound like real speech: warm, impatient or funny. Order exactly the given foods and counts, " +
      "with every count said as a word, and mention no other food or number. Use the language's own script. " +
      "englishText is a natural English translation. romanNumbers are that language's words for 1, 2, 3 and 4 in Roman letters.",
    input: `Language: ${LANGUAGE_NAMES[language]}\nOrder: ${JSON.stringify(plate)}`,
    outputSchema: wordingSchema,
    temperature: 0.9,
  });
}

function countFood(transcript: string, language: LanguageCode) {
  return llm.generate({
    instructions:
      "Count what this dhaba customer ordered. Use 0 for food they didn't order. If they correct themselves, use the final count.",
    input: `Language: ${LANGUAGE_NAMES[language]}\nCustomer said: ${transcript}`,
    outputSchema: countedPlateSchema,
    temperature: 0,
  });
}

/** A rival worth beating: usually right, never quick. */
function makePracticeServing(order: DhabaOrder): TimedMove<DhabaMove>[] {
  const CHANCE_OF_MISTAKE = 0.35;
  const plate = { ...order.plate };
  const [food] = pickRandom(FOOD_IDS.filter((id) => plate[id]), 1);
  if (Math.random() < CHANCE_OF_MISTAKE) plate[food!] = plate[food!]! + 1;
  return [{ move: { plate }, elapsedMs: randomBetween(8_000, 14_000) }];
}
