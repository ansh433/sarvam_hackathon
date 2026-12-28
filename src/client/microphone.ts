import { SAMPLES_PER_FRAME, SPEECH_SAMPLE_RATE } from "../games/speech.ts";

/** What playing back needs. WebM works on Android and MP4 on iPhones. */
const RECORDING_TYPES = ["audio/webm;codecs=opus", "audio/mp4"];
const RECORDING_BITS_PER_SECOND = 32_000;

type OpenMicrophone = { stream: MediaStream; context: AudioContext; source: MediaStreamAudioSourceNode };

let opening: Promise<OpenMicrophone> | null = null;

async function open(): Promise<OpenMicrophone> {
  // Automatic gain would lift a quiet room until silence sounds like talking.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
  });
  try {
    const context = new AudioContext({ sampleRate: SPEECH_SAMPLE_RATE });
    await context.audioWorklet.addModule("/mic-worklet.js");
    return { stream, context, source: context.createMediaStreamSource(stream) };
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
}

/** Shows the browser's question the first time. Asked before a match, so it never eats into the minute. */
export async function askForMicrophone(): Promise<boolean> {
  opening ??= open();
  try {
    await opening;
    return true;
  } catch {
    opening = null;
    return false;
  }
}

/** Turns off the phone's "recording" light. */
export function closeMicrophone(): void {
  const closing = opening;
  opening = null;
  void closing
    ?.then(({ stream, context }) => {
      stream.getTracks().forEach((track) => track.stop());
      return context.close();
    })
    .catch(() => undefined); // It never opened.
}

export type SpokenRun = { samples: Int16Array<ArrayBuffer>; recording: Blob | null };
export type Listening = { stop: () => Promise<SpokenRun> };

export async function startListening(onFrame: (frame: Int16Array) => void): Promise<Listening> {
  if (!(await askForMicrophone()) || !opening) throw new Error("The microphone is blocked");
  const { stream, context, source } = await opening;
  await context.resume();

  const frames: Int16Array[] = [];
  const worklet = new AudioWorkletNode(context, "mic-worklet", {
    processorOptions: { samplesPerFrame: SAMPLES_PER_FRAME },
  });
  worklet.port.onmessage = ({ data }: MessageEvent<Int16Array>) => {
    frames.push(data);
    onFrame(data);
  };
  source.connect(worklet);
  const finishRecording = startRecording(stream);

  return {
    async stop() {
      worklet.port.onmessage = null;
      source.disconnect(worklet);
      const samples = new Int16Array(frames.length * SAMPLES_PER_FRAME);
      frames.forEach((frame, i) => samples.set(frame, i * SAMPLES_PER_FRAME));
      return { samples, recording: await finishRecording() };
    },
  };
}

/** A small copy for playing back. The game itself only needs the samples, so a phone without this can still play. */
function startRecording(stream: MediaStream): () => Promise<Blob | null> {
  const mimeType = RECORDING_TYPES.find((type) => globalThis.MediaRecorder?.isTypeSupported(type));
  if (!mimeType) return async () => null;
  const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: RECORDING_BITS_PER_SECOND });
  const chunks: Blob[] = [];
  recorder.ondataavailable = ({ data }) => chunks.push(data);
  recorder.start();
  return () =>
    new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      recorder.stop();
    });
}
