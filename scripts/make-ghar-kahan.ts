import { z } from "zod";
import type { TimedMove } from "../src/games/game.ts";
import type { GharCall, GharMove } from "../src/games/ghar-kahan/ghar-kahan.types.ts";
import { STATE_CODES, tilesBetween, type StateCode } from "../src/games/ghar-kahan/state-map.ts";
import { LANGUAGE_CODES, LANGUAGE_NAMES, type LanguageCode } from "../src/games/languages.ts";
import { VOICES } from "../src/server/sarvam/sarvam.config.ts";
import { stt } from "../src/server/sarvam/stt.ts";
import { translator } from "../src/server/sarvam/translator.ts";
import { tts } from "../src/server/sarvam/tts.ts";
import { pickRandom, randomBetween, saveChallenge, saveClip } from "./save-challenge.ts";

/**
 * Makes new Ghar Kahan? challenges: node scripts/make-ghar-kahan.ts 10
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

const challengeCount = z.coerce.number().int().min(1).parse(process.argv[2] ?? 1);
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
  const spokenText = await translator.translate(ENGLISH_TEXT, language);
  const mp3 = await tts.speak({ text: spokenText, language, voice: VOICES[language].maa, pace: 1 });
  const heard = await stt.listen(mp3);
  if (heard.language !== language) {
    console.log(`Skipped ${LANGUAGE_NAMES[language]}: it was heard as ${heard.language}`);
    return null;
  }
  return { clip: await saveClip(mp3), language, homeStates, englishText: ENGLISH_TEXT };
}

/** Finds home about half the time, and otherwise lands next door. */
function makePracticePin(call: GharCall): TimedMove<GharMove>[] {
  const isRight = Math.random() < 0.5;
  const home = call.homeStates[0]!;
  const neighbours = STATE_CODES.filter((code) => !call.homeStates.includes(code) && tilesBetween(code, home) <= 1);
  const stateCode = isRight ? home : (pickRandom(neighbours, 1)[0] ?? home);
  return [{ move: { stateCode }, elapsedMs: randomBetween(4_000, 9_000) }];
}
