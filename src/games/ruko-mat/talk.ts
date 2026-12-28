import { findVoice, LEVEL_FRAME_MS } from "../speech.ts";

export const TALK_LIMIT_MS = 60_000;
export const PAUSE_LIMIT_MS = 2_000;
/** Time to read the topic and open your mouth. */
export const OPENING_LIMIT_MS = 5_000;

/** Surprise words land after this much talking, not at a set time, so a slow start loses nothing. */
export const WORD_DROPS_AT_MS = [5_000, 15_000, 30_000];

/** A cough or a door is shorter than this, so it doesn't start the clock. */
const OPENING_VOICE_MS = 300;
const OPENING_WINDOW_MS = 500;

export type Talk = {
  hasStarted: boolean;
  /** From the first word to the last, pauses included. */
  spokeMs: number;
  /** The silence right now. Before the first word, how long they've taken to begin. */
  pauseMs: number;
  longestPauseMs: number;
  isOver: boolean;
  /** Still going when the minute ran out. */
  didFinish: boolean;
};

/** Follows a run up to the moment it ends. Anything recorded after that is ignored. */
export function followTalk(levels: number[]): Talk {
  const voice = findVoice(levels.slice(0, TALK_LIMIT_MS / LEVEL_FRAME_MS));
  const windowFrames = OPENING_WINDOW_MS / LEVEL_FRAME_MS;
  let startMs: number | null = null;
  let lastVoiceEndMs = 0;
  let longestPauseMs = 0;

  for (let i = 0; i < voice.length; i++) {
    const nowMs = (i + 1) * LEVEL_FRAME_MS;
    if (startMs === null) {
      const recent = voice.slice(Math.max(0, i + 1 - windowFrames), i + 1);
      if (recent.filter(Boolean).length * LEVEL_FRAME_MS >= OPENING_VOICE_MS) {
        startMs = nowMs - (recent.length - recent.indexOf(true)) * LEVEL_FRAME_MS;
        lastVoiceEndMs = nowMs;
      } else if (nowMs >= OPENING_LIMIT_MS) {
        return { hasStarted: false, spokeMs: 0, pauseMs: nowMs, longestPauseMs: 0, isOver: true, didFinish: false };
      }
      continue;
    }

    if (voice[i]) lastVoiceEndMs = nowMs;
    const pauseMs = nowMs - lastVoiceEndMs;
    if (pauseMs >= PAUSE_LIMIT_MS) {
      // The pause that ended the run isn't one they recovered from, so it isn't their longest.
      return {
        hasStarted: true,
        spokeMs: lastVoiceEndMs - startMs,
        pauseMs,
        longestPauseMs,
        isOver: true,
        didFinish: false,
      };
    }
    if (voice[i] && i > 0) longestPauseMs = Math.max(longestPauseMs, silenceBefore(voice, i) * LEVEL_FRAME_MS);
  }

  const recordedMs = voice.length * LEVEL_FRAME_MS;
  const isFullMinute = recordedMs >= TALK_LIMIT_MS;
  if (startMs === null) {
    return {
      hasStarted: false,
      spokeMs: 0,
      pauseMs: recordedMs,
      longestPauseMs: 0,
      isOver: isFullMinute,
      didFinish: false,
    };
  }
  return {
    hasStarted: true,
    spokeMs: (isFullMinute ? recordedMs : lastVoiceEndMs) - startMs,
    pauseMs: recordedMs - lastVoiceEndMs,
    longestPauseMs,
    isOver: isFullMinute,
    didFinish: isFullMinute,
  };
}

function silenceBefore(voice: boolean[], index: number): number {
  const previousVoice = voice.lastIndexOf(true, index - 1);
  return previousVoice === -1 ? 0 : index - previousVoice - 1;
}
