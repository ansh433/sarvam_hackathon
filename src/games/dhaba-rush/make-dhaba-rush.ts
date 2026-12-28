import { readFile } from "node:fs/promises";
import { z } from "zod";
import { CUSTOMER_LOOKS } from "../../design/art/characters.ts";
import { env } from "../../shared/env.ts";
import type { TimedMove } from "../game.ts";
import { LANGUAGE_CODES, LANGUAGE_NAMES, type LanguageCode } from "../languages.ts";
import { pickRandom, randomBetween, saveChallenge, speakOnce } from "../save-challenge.ts";
import { VOICES } from "../voices.ts";
import { type DhabaMove, type DhabaOrder, FOOD_IDS, type Plate } from "./dhaba-rush.types.ts";

/**
 * Makes new Dhaba Rush challenges: node src/games/dhaba-rush/make-dhaba-rush.ts 5
 * It spends Sarvam credits.
 *
 * The code picks the plate, so the answer is never an AI's opinion. Sarvam 105B only words the
 * order and Bulbul speaks it. Then Saaras listens to the recording and 105B counts the food from
 * that transcript alone. An order is kept only when the count matches the plate it started from.
 */
const FOODS_BY_ORDER = [2, 2, 3, 4];
const MAX_COUNT = 4;
const TRIES_PER_ORDER = 4;
/** Caps what one reply can cost. 105B thinks before it answers, so this is far more than the JSON needs. */
const MAX_REPLY_TOKENS = 4_000;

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

const chatReplySchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) });
const transcriptSchema = z.object({ transcript: z.string() });

const challengeCount = z.coerce
  .number()
  .int()
  .min(1)
  .parse(process.argv[2] ?? 1);
for (let i = 0; i < challengeCount; i++) {
  const languages: LanguageCode[] = [
    "hi-IN",
    ...pickRandom(
      LANGUAGE_CODES.filter((code) => code !== "hi-IN"),
      3,
    ),
  ];
  const orders: DhabaOrder[] = [];
  for (const [index, language] of languages.entries()) orders.push(await makeOrder(language, FOODS_BY_ORDER[index]!));
  console.log(`Saved ${await saveChallenge("dhaba-rush", orders, orders.map(makePracticeServing))}`);
}

async function makeOrder(language: LanguageCode, foodCount: number): Promise<DhabaOrder> {
  for (let attempt = 1; attempt <= TRIES_PER_ORDER; attempt++) {
    const plate: Plate = Object.fromEntries(
      pickRandom(FOOD_IDS, foodCount).map((food) => [food, randomBetween(1, MAX_COUNT)]),
    );
    const { spokenText, englishText, romanNumbers } = await wordOrder(plate, language);
    const clip = await speakOrder(spokenText, language);
    const heardPlate = await countFood(await hearOrder(clip), language);
    if (FOOD_IDS.every((food) => heardPlate[food] === (plate[food] ?? 0))) {
      return {
        clip,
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

async function wordOrder(plate: Plate, language: LanguageCode) {
  const response = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-105b",
      temperature: 0.9,
      max_tokens: MAX_REPLY_TOKENS,
      messages: [
        {
          role: "system",
          content:
            "You write one short line that a hungry customer shouts at an Indian roadside dhaba. " +
            "Sound like real speech: warm, impatient or funny. Order exactly the given foods and counts, " +
            "with every count said as a word, and mention no other food or number. Use the language's own script. " +
            "englishText is a natural English translation. " +
            "romanNumbers are that language's words for 1, 2, 3 and 4 in Roman letters.",
        },
        { role: "user", content: `Language: ${LANGUAGE_NAMES[language]}\nOrder: ${JSON.stringify(plate)}` },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "wording", strict: true, schema: z.toJSONSchema(wordingSchema) },
      },
    }),
  });
  if (!response.ok) throw new Error(`Sarvam 105B answered ${response.status}: ${await response.text()}`);
  const reply = chatReplySchema.parse(await response.json());
  return wordingSchema.parse(JSON.parse(reply.choices[0]!.message.content));
}

function speakOrder(text: string, language: LanguageCode): Promise<string> {
  const request = {
    model: "bulbul:v4-flash",
    text,
    language_code: language,
    speaker: pickRandom(VOICES[language].customers, 1)[0]!,
    pace: 1.05,
    output_audio_codec: "mp3",
  };
  return speakOnce(request, async () => {
    const response = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
      method: "POST",
      headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error(`Bulbul answered ${response.status}: ${await response.text()}`);
    return new Uint8Array(await response.arrayBuffer());
  });
}

async function hearOrder(clip: string): Promise<string> {
  const form = new FormData();
  form.set("file", new Blob([await readFile(`public${clip}`)], { type: "audio/mpeg" }), "order.mp3");
  form.set("model", "saaras:v4");
  form.set("language_code", "unknown");
  form.set("mode", "transcribe");
  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY },
    body: form,
  });
  if (!response.ok) throw new Error(`Saaras answered ${response.status}: ${await response.text()}`);
  return transcriptSchema.parse(await response.json()).transcript;
}

async function countFood(transcript: string, language: LanguageCode) {
  const response = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-105b",
      temperature: 0,
      max_tokens: MAX_REPLY_TOKENS,
      messages: [
        {
          role: "system",
          content:
            "Count what this dhaba customer ordered. Use 0 for food they didn't order. " +
            "If they correct themselves, use the final count.",
        },
        { role: "user", content: `Language: ${LANGUAGE_NAMES[language]}\nCustomer said: ${transcript}` },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "plate", strict: true, schema: z.toJSONSchema(countedPlateSchema) },
      },
    }),
  });
  if (!response.ok) throw new Error(`Sarvam 105B answered ${response.status}: ${await response.text()}`);
  const reply = chatReplySchema.parse(await response.json());
  return countedPlateSchema.parse(JSON.parse(reply.choices[0]!.message.content));
}

/** A rival worth beating: usually right, never quick. */
function makePracticeServing(order: DhabaOrder): TimedMove<DhabaMove>[] {
  const CHANCE_OF_MISTAKE = 0.35;
  const plate = { ...order.plate };
  const [food] = pickRandom(
    FOOD_IDS.filter((id) => plate[id]),
    1,
  );
  if (Math.random() < CHANCE_OF_MISTAKE) plate[food!] = plate[food!]! + 1;
  return [{ move: { plate }, elapsedMs: randomBetween(8_000, 14_000) }];
}
