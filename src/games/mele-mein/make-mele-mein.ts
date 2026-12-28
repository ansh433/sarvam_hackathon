import { z } from "zod";
import { env } from "../../shared/env.ts";
import type { TimedMove } from "../game.ts";
import { LANGUAGE_CODES, type LanguageCode } from "../languages.ts";
import { pickRandom, randomBetween, saveChallenge, speakOnce } from "../save-challenge.ts";
import { VOICES } from "../voices.ts";
import type { FairMove, FairPerson, FairSearch, FairSpot } from "./mele-mein.types.ts";

/**
 * Makes new Mele Mein challenges: node src/games/mele-mein/make-mele-mein.ts 5
 * It spends Sarvam credits.
 *
 * Everyone at the fair speaks a different language. Sarvam Translate words both lines and Bulbul
 * speaks them in the same voice: one line says who you're looking for, the other is heard in the crowd.
 */
const LOST_LINE = "Where are you? I can't find you anywhere in this crowd!";
const CROWD_LINE = "I'm standing right here, near the lights. Come quickly, the fair is about to close!";

/** Each search is more crowded than the last. Spots leave room for the torch at every edge. */
const SPOTS_BY_SEARCH: FairSpot[][] = [
  [
    { x: 24, y: 40 },
    { x: 76, y: 36 },
    { x: 22, y: 80 },
    { x: 78, y: 78 },
  ],
  [
    { x: 50, y: 28 },
    { x: 20, y: 48 },
    { x: 80, y: 50 },
    { x: 28, y: 84 },
    { x: 74, y: 86 },
  ],
  [
    { x: 22, y: 30 },
    { x: 52, y: 26 },
    { x: 82, y: 32 },
    { x: 18, y: 60 },
    { x: 54, y: 58 },
    { x: 84, y: 66 },
    { x: 36, y: 88 },
  ],
];

type Visitor = { language: LanguageCode; lostClip: string; crowdClip: string };

const translationSchema = z.object({ translated_text: z.string().min(1) });

const challengeCount = z.coerce
  .number()
  .int()
  .min(1)
  .parse(process.argv[2] ?? 1);
const visitors: Visitor[] = [];
for (const language of LANGUAGE_CODES) {
  visitors.push({
    language,
    lostClip: await speak(await translate(LOST_LINE, language), language),
    crowdClip: await speak(await translate(CROWD_LINE, language), language),
  });
}
for (let i = 0; i < challengeCount; i++) {
  const searches = SPOTS_BY_SEARCH.map(makeSearch);
  console.log(`Saved ${await saveChallenge("mele-mein", searches, searches.map(makePracticePick))}`);
}

function makeSearch(spots: FairSpot[]): FairSearch {
  const present = pickRandom(visitors, spots.length);
  const lostPersonIndex = randomBetween(0, present.length - 1);
  const crowd: FairPerson[] = present.map(({ crowdClip, language }, i) => ({
    clip: crowdClip,
    language,
    spot: spots[i]!,
  }));
  return { lostClip: present[lostPersonIndex]!.lostClip, lostPersonIndex, crowd };
}

async function translate(englishText: string, language: LanguageCode): Promise<string> {
  const response = await fetch("https://api.sarvam.ai/translate", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      model: "mayura:v1",
      input: englishText,
      source_language_code: "en-IN",
      target_language_code: language,
      speaker_gender: "Female",
      mode: "modern-colloquial",
    }),
  });
  if (!response.ok) throw new Error(`Translate answered ${response.status}: ${await response.text()}`);
  return translationSchema.parse(await response.json()).translated_text;
}

function speak(text: string, language: LanguageCode): Promise<string> {
  const request = {
    model: "bulbul:v4-flash",
    text,
    language_code: language,
    speaker: VOICES[language].maa,
    pace: 1,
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

/** Finds the right person two times in three, but takes a while to walk there. */
function makePracticePick({ crowd, lostPersonIndex }: FairSearch): TimedMove<FairMove>[] {
  const isFound = Math.random() < 0.66;
  const personIndex = isFound ? lostPersonIndex : (lostPersonIndex + 1) % crowd.length;
  return [{ move: { personIndex }, elapsedMs: randomBetween(14_000, 28_000) }];
}
