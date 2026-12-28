import { z } from "zod";
import { measureLevels, SAMPLES_PER_FRAME, SPEECH_SAMPLE_RATE, type Speech } from "../../games/speech.ts";
import { env } from "../../shared/env.ts";
import { getIndiaDay } from "../../shared/india-day.ts";
import { reserveSpeechSeconds } from "./speech-usage.repository.ts";

/** Players are watching a "checking" screen, so a slow answer counts as no answer. */
const LONGEST_WAIT_MS = 12_000;
/** Saaras takes half a minute per request. */
const LONGEST_PIECE_SECONDS = 29;

const transcriptSchema = z.object({ transcript: z.string() });

export async function readRecording(samples: Int16Array): Promise<Speech> {
  const levels = measureLevels(samples);
  if (samples.length === 0) return { levels, transcript: "", isDailyLimitReached: false };
  try {
    const pieces = cutAtQuietMoments(samples, levels);
    // Each request is billed by the second, rounded up.
    const billedSeconds = pieces.reduce((sum, piece) => sum + Math.ceil(piece.length / SPEECH_SAMPLE_RATE), 0);
    const isWithinLimit = await reserveSpeechSeconds(getIndiaDay(Date.now()), billedSeconds);
    if (!isWithinLimit) return { levels, transcript: null, isDailyLimitReached: env.SPEECH_MINUTES_PER_DAY > 0 };

    const signal = AbortSignal.timeout(LONGEST_WAIT_MS);
    const transcripts = await Promise.all(pieces.map((piece) => transcribePiece(piece, signal)));
    return { levels, transcript: transcripts.join(" "), isDailyLimitReached: false };
  } catch (error) {
    console.error("Could not transcribe a run, so it scores on time alone", error);
    return { levels, transcript: null, isDailyLimitReached: false };
  }
}

async function transcribePiece(samples: Int16Array, signal: AbortSignal): Promise<string> {
  const form = new FormData();
  form.set("file", new Blob([Int16Array.from(samples)]), "speech.pcm");
  form.set("model", "saaras:v4");
  form.set("input_audio_codec", "pcm_s16le");
  form.set("language_code", "unknown");
  // Mixed Hindi and English keeps each word in its own script.
  form.set("mode", "codemix");
  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY },
    body: form,
    signal,
  });
  if (!response.ok) throw new Error(`Saaras answered ${response.status}: ${await response.text()}`);
  return transcriptSchema.parse(await response.json()).transcript;
}

/** Cutting where it's quietest keeps words whole. */
function cutAtQuietMoments(samples: Int16Array, levels: number[]): Int16Array[] {
  const framesPerSecond = SPEECH_SAMPLE_RATE / SAMPLES_PER_FRAME;
  const longestPiece = LONGEST_PIECE_SECONDS * framesPerSecond;
  const pieces: Int16Array[] = [];
  let start = 0;
  while (levels.length - start > longestPiece) {
    const searchFrom = start + longestPiece / 2;
    const candidates = levels.slice(searchFrom, start + longestPiece);
    const cut = searchFrom + candidates.indexOf(Math.min(...candidates));
    pieces.push(samples.subarray(start * SAMPLES_PER_FRAME, cut * SAMPLES_PER_FRAME));
    start = cut;
  }
  return [...pieces, samples.subarray(start * SAMPLES_PER_FRAME)];
}
