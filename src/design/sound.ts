import { getServerNowMs } from "../client/server-clock.ts";

/** Voices are downloaded files. Taps, wins and misses are made here, so they play with no delay. */

let audio: AudioContext | null = null;
const loadedClips = new Map<string, Promise<AudioBuffer>>();
let playingClip: AudioBufferSourceNode | null = null;

/** Browsers only allow sound after a tap, so this runs on every tap until it works. */
export function unlockSound(): void {
  audio ??= new AudioContext();
  if (audio.state !== "running") void audio.resume();
}

export function preloadClips(urls: string[]): void {
  for (const url of urls) loadClip(url).catch(() => loadedClips.delete(url)); // Tried again when it's time to play.
}

function loadClip(url: string): Promise<AudioBuffer> {
  audio ??= new AudioContext();
  const context = audio;
  let clip = loadedClips.get(url);
  if (!clip) {
    clip = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`Clip answered ${response.status}`);
      return context.decodeAudioData(await response.arrayBuffer());
    });
    loadedClips.set(url, clip);
  }
  return clip;
}

/**
 * Starts the clip at a moment on the server's clock, so both phones hear it together.
 * A phone that arrives late joins partway through instead of falling behind.
 */
export async function playClipAt(
  url: string,
  startsAtMs: number,
  onSpeaking: (isSpeaking: boolean) => void,
): Promise<void> {
  const clip = await loadClip(url);
  if (!audio) return;
  stopClip();
  const delaySeconds = (startsAtMs - getServerNowMs()) / 1000;
  const alreadyPlayedSeconds = Math.max(0, -delaySeconds);
  if (alreadyPlayedSeconds >= clip.duration) return;

  const source = audio.createBufferSource();
  source.buffer = clip;
  source.connect(audio.destination);
  source.start(audio.currentTime + Math.max(0, delaySeconds), alreadyPlayedSeconds);
  playingClip = source;
  const speakingTimer = setTimeout(() => onSpeaking(true), Math.max(0, delaySeconds * 1000));
  source.onended = () => {
    clearTimeout(speakingTimer);
    if (playingClip === source) playingClip = null;
    onSpeaking(false);
  };
}

export function stopClip(): void {
  playingClip?.stop();
  playingClip = null;
}

export type CrowdVoice = { setPlace: (loudness: number, side: number) => void };

/** Voices that repeat until stopped. The game moves each one closer or further away. */
export async function startCrowd(urls: string[]): Promise<{ voices: CrowdVoice[]; stop: () => void }> {
  const clips = await Promise.all(urls.map(loadClip));
  if (!audio) throw new Error("Sound hasn't been allowed yet");
  const context = audio;
  const GLIDE_SECONDS = 0.06;
  const BREATH_SECONDS = 0.6;
  const sources = clips.map((clip, i) => {
    const source = context.createBufferSource();
    source.buffer = addSilence(context, clip, BREATH_SECONDS);
    source.loop = true;
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    gain.gain.value = 0;
    source.connect(gain).connect(panner).connect(context.destination);
    // Each begins somewhere else in the sentence, or the crowd would chant together.
    source.start(0, (i * 1.3) % clip.duration);
    return { source, gain, panner };
  });
  return {
    voices: sources.map(({ gain, panner }) => ({
      setPlace(loudness, side) {
        gain.gain.setTargetAtTime(loudness, context.currentTime, GLIDE_SECONDS);
        panner.pan.setTargetAtTime(side, context.currentTime, GLIDE_SECONDS);
      },
    })),
    stop: () => sources.forEach(({ source }) => source.stop()),
  };
}

function addSilence(context: AudioContext, clip: AudioBuffer, seconds: number): AudioBuffer {
  const padded = context.createBuffer(1, clip.length + Math.round(clip.sampleRate * seconds), clip.sampleRate);
  padded.copyToChannel(clip.getChannelData(0), 0);
  return padded;
}

type Tone = { hz: number; atSeconds?: number; lengthSeconds?: number; wave?: OscillatorType; volume?: number };

function playTone({ hz, atSeconds = 0, lengthSeconds = 0.12, wave = "triangle", volume = 0.14 }: Tone): void {
  if (audio?.state !== "running") return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + atSeconds;
  oscillator.type = wave;
  oscillator.frequency.value = hz;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + lengthSeconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + lengthSeconds);
}

const vibrate = (pattern: number | number[]) => navigator.vibrate?.(pattern);

export const effects = {
  tap() {
    playTone({ hz: 520, lengthSeconds: 0.06 });
    vibrate(8);
  },
  /** Two short toots and a long one, like a highway truck. */
  horn() {
    [0, 0.13, 0.26].forEach((atSeconds, i) => {
      const lengthSeconds = i === 2 ? 0.42 : 0.1;
      for (const hz of [311, 392, 466]) playTone({ hz, atSeconds, lengthSeconds, wave: "sawtooth", volume: 0.07 });
    });
    vibrate([25, 60, 25, 60, 90]);
  },
  /** Climbs with the count, so a full plate sounds full. */
  addFood(count: number) {
    playTone({ hz: 420 + count * 70, lengthSeconds: 0.09 });
    vibrate(8);
  },
  removeFood() {
    playTone({ hz: 300, lengthSeconds: 0.08 });
  },
  submit() {
    playTone({ hz: 330, lengthSeconds: 0.08 });
    playTone({ hz: 495, atSeconds: 0.06, lengthSeconds: 0.12 });
    vibrate(18);
  },
  rivalDone() {
    playTone({ hz: 280, wave: "square", volume: 0.05, lengthSeconds: 0.1 });
    playTone({ hz: 280, atSeconds: 0.13, wave: "square", volume: 0.05, lengthSeconds: 0.1 });
  },
  countdown() {
    playTone({ hz: 440, lengthSeconds: 0.1 });
  },
  go() {
    playTone({ hz: 880, lengthSeconds: 0.16 });
    vibrate(45);
  },
  slam() {
    playTone({ hz: 90, wave: "sawtooth", lengthSeconds: 0.25, volume: 0.2 });
    vibrate(35);
  },
  right() {
    playTone({ hz: 660 });
    playTone({ hz: 990, atSeconds: 0.08, lengthSeconds: 0.2 });
    vibrate([12, 40, 20]);
  },
  wrong() {
    playTone({ hz: 170, wave: "sawtooth", lengthSeconds: 0.22, volume: 0.08 });
    vibrate(60);
  },
  win() {
    [523, 659, 784, 1047].forEach((hz, i) => playTone({ hz, atSeconds: i * 0.1, lengthSeconds: 0.28 }));
    vibrate([20, 50, 20, 50, 60]);
  },
  lose() {
    [392, 330, 262].forEach((hz, i) => playTone({ hz, atSeconds: i * 0.16, lengthSeconds: 0.28 }));
  },
};
