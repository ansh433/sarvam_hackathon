import { getServerNowMs } from "./server-clock.ts";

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
export async function playClipAt(url: string, startsAtMs: number, onSpeaking: (isSpeaking: boolean) => void): Promise<void> {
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
