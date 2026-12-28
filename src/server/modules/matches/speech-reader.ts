import { SAMPLES_PER_FRAME, SPEECH_SAMPLE_RATE, measureLevels, type Speech } from "../../../games/speech.ts";
import { MAX_LISTEN_SECONDS, stt } from "../../sarvam/stt.ts";

/** Players are watching a "checking" screen, so a slow answer counts as no answer. */
const LONGEST_WAIT_MS = 12_000;

export async function readRecording(samples: Int16Array): Promise<Speech> {
  const levels = measureLevels(samples);
  return { levels, transcript: samples.length === 0 ? "" : await transcribe(samples, levels) };
}

async function transcribe(samples: Int16Array, levels: number[]): Promise<string | null> {
  try {
    const heard = await Promise.race([
      Promise.all(cutAtQuietMoments(samples, levels).map((piece) => stt.listenToSpeech(piece))),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Saaras took too long")), LONGEST_WAIT_MS).unref()),
    ]);
    return heard.map(({ transcript }) => transcript).join(" ");
  } catch (error) {
    console.error("Could not transcribe a run, so it scores on time alone", error);
    return null;
  }
}

/** Saaras takes half a minute at a time. Cutting where it's quietest keeps words whole. */
function cutAtQuietMoments(samples: Int16Array, levels: number[]): Int16Array[] {
  const framesPerSecond = SPEECH_SAMPLE_RATE / SAMPLES_PER_FRAME;
  const longestPiece = (MAX_LISTEN_SECONDS - 1) * framesPerSecond;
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
