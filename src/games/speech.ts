/** Listening to loudness only. The phone runs this live and the server runs it again on the recording, so they agree. */

export const SPEECH_SAMPLE_RATE = 16_000;
export const LEVEL_FRAME_MS = 50;
export const SAMPLES_PER_FRAME = (SPEECH_SAMPLE_RATE * LEVEL_FRAME_MS) / 1000;

/** What a speaking game gets to score. */
export type Speech = {
  /** Loudness of every 50 ms, in decibels below the loudest a phone can record. */
  levels: number[];
  /** What Saaras heard. Null when it couldn't be asked. */
  transcript: string | null;
  /** True when Saaras wasn't asked because the day's speech is used up. */
  isDailyLimitReached: boolean;
};

const SILENCE_DB = -100;
/** Quieter than this is never a voice, however silent the room is. */
const QUIETEST_VOICE_DB = -48;
/** A voice has to stand out this much from the room's own noise. */
const VOICE_ABOVE_ROOM_DB = 10;
/** The room's noise is the quietest recent moment. It creeps up, so a fan switched on is soon ignored. */
const ROOM_RISE_DB_PER_FRAME = 0.15;

export function measureLevel(samples: Int16Array): number {
  const LOUDEST = 32_768;
  const meanSquare = samples.reduce((sum, sample) => sum + (sample / LOUDEST) ** 2, 0) / samples.length;
  return meanSquare > 0 ? Math.max(SILENCE_DB, 10 * Math.log10(meanSquare)) : SILENCE_DB;
}

export function measureLevels(samples: Int16Array): number[] {
  const frameCount = Math.floor(samples.length / SAMPLES_PER_FRAME);
  return Array.from({ length: frameCount }, (_, i) =>
    measureLevel(samples.subarray(i * SAMPLES_PER_FRAME, (i + 1) * SAMPLES_PER_FRAME)),
  );
}

/** Whether each moment is a voice. Each answer depends only on what came before it, so it never changes later. */
export function findVoice(levels: number[]): boolean[] {
  let roomLevel = QUIETEST_VOICE_DB - VOICE_ABOVE_ROOM_DB;
  return levels.map((level) => {
    roomLevel = Math.min(level, roomLevel + ROOM_RISE_DB_PER_FRAME);
    return level > Math.max(QUIETEST_VOICE_DB, roomLevel + VOICE_ABOVE_ROOM_DB);
  });
}
