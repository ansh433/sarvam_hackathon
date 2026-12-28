import { readFile } from "node:fs/promises";
import { z } from "zod";
import { env } from "../../shared/env.ts";
import type { TimedMove } from "../game.ts";
import { LANGUAGE_CODES, LANGUAGE_NAMES, type LanguageCode } from "../languages.ts";
import { pickRandom, randomBetween, saveChallenge, speakOnce } from "../save-challenge.ts";
import { VOICES } from "../voices.ts";
import type { GharCall, GharMove } from "./ghar-kahan.types.ts";
import { STATE_CODES, type StateCode, tilesBetween } from "./state-map.ts";

/**
 * Makes new Ghar Kahan? challenges: node src/games/ghar-kahan/make-ghar-kahan.ts 10
 * It spends Sarvam credits.
 *
 * Sarvam Translate puts Maa's line into each language and Bulbul speaks it. Saaras then hears the
 * recording without being told the language, and a call is used only if it recognises the right one.
 */
const ENGLISH_TEXT = "Come home soon, food is ready. And don't forget to bring mangoes!";
const CALLS_PER_CHALLENGE = 5;

/** Hindi is left out because it is home in too many states to be a fair question. */
const HOME_STATES: Partial<Record<LanguageCode, StateCode[]>> = {
  "pa-IN": ["PB"],
  "ta-IN": ["TN"],
  "te-IN": ["TS", "AP"],
  "kn-IN": ["KA"],
  "ml-IN": ["KL"],
  "mr-IN": ["MH", "GA"],
  "gu-IN": ["GJ"],
  "bn-IN": ["WB", "TR"],
  "od-IN": ["OD"],
};

const translationSchema = z.object({ translated_text: z.string().min(1) });
const heardSchema = z.object({ language_code: z.string().nullable() });

const challengeCount = z.coerce
  .number()
  .int()
  .min(1)
  .parse(process.argv[2] ?? 1);
const calls: GharCall[] = [];
for (const language of LANGUAGE_CODES) {
  const call = await makeCall(language);
  if (call) calls.push(call);
}
if (calls.length < CALLS_PER_CHALLENGE) throw new Error(`Only ${calls.length} languages came out clearly`);
for (let i = 0; i < challengeCount; i++) {
  const chosen = pickRandom(calls, CALLS_PER_CHALLENGE);
  console.log(`Saved ${await saveChallenge("ghar-kahan", chosen, chosen.map(makePracticePin))}`);
}

async function makeCall(language: LanguageCode): Promise<GharCall | null> {
  const homeStates = HOME_STATES[language];
  if (!homeStates) return null;
  const clip = await speakAsMaa(await translate(language), language);
  const heardLanguage = await hearLanguage(clip);
  if (heardLanguage !== language) {
    console.log(`Skipped ${LANGUAGE_NAMES[language]}: it was heard as ${heardLanguage}`);
    return null;
  }
  return { clip, language, homeStates, englishText: ENGLISH_TEXT };
}

async function translate(language: LanguageCode): Promise<string> {
  const response = await fetch("https://api.sarvam.ai/translate", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      model: "mayura:v1",
      input: ENGLISH_TEXT,
      source_language_code: "en-IN",
      target_language_code: language,
      speaker_gender: "Female",
      // How people talk at home, not how newspapers write.
      mode: "modern-colloquial",
    }),
  });
  if (!response.ok) throw new Error(`Translate answered ${response.status}: ${await response.text()}`);
  return translationSchema.parse(await response.json()).translated_text;
}

function speakAsMaa(text: string, language: LanguageCode): Promise<string> {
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

async function hearLanguage(clip: string): Promise<string | null> {
  const form = new FormData();
  form.set("file", new Blob([await readFile(`public${clip}`)], { type: "audio/mpeg" }), "call.mp3");
  form.set("model", "saaras:v4");
  form.set("language_code", "unknown");
  form.set("mode", "transcribe");
  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY },
    body: form,
  });
  if (!response.ok) throw new Error(`Saaras answered ${response.status}: ${await response.text()}`);
  return heardSchema.parse(await response.json()).language_code;
}

/** Finds home about half the time, and otherwise lands next door. */
function makePracticePin(call: GharCall): TimedMove<GharMove>[] {
  const isRight = Math.random() < 0.5;
  const home = call.homeStates[0]!;
  const neighbours = STATE_CODES.filter((code) => !call.homeStates.includes(code) && tilesBetween(code, home) <= 1);
  const stateCode = isRight ? home : (pickRandom(neighbours, 1)[0] ?? home);
  return [{ move: { stateCode }, elapsedMs: randomBetween(4_000, 9_000) }];
}
