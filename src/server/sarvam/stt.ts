import { z } from "zod";
import { postToSarvam } from "./request.ts";
import { STT_MODEL } from "./sarvam.config.ts";

const transcriptSchema = z.object({ transcript: z.string(), language_code: z.string().nullable() });

type Heard = { transcript: string; language: string | null };

/** The longest recording one request may hold. */
export const MAX_LISTEN_SECONDS = 30;

export const stt = {
  /** Saaras listens without being told the language, so its answer can check a recording. */
  listen(mp3: Uint8Array): Promise<Heard> {
    const form = new FormData();
    form.set("file", new Blob([Uint8Array.from(mp3)], { type: "audio/mpeg" }), "clip.mp3");
    form.set("mode", "transcribe");
    return transcribe(form);
  },

  /** A player talking, as raw 16 kHz samples. Mixed Hindi and English keeps each word in its own script. */
  listenToSpeech(samples: Int16Array): Promise<Heard> {
    const form = new FormData();
    form.set("file", new Blob([Int16Array.from(samples)]), "speech.pcm");
    form.set("input_audio_codec", "pcm_s16le");
    form.set("mode", "codemix");
    return transcribe(form);
  },
};

async function transcribe(form: FormData): Promise<Heard> {
  form.set("model", STT_MODEL);
  form.set("language_code", "unknown");
  const reply = transcriptSchema.parse(await (await postToSarvam("/speech-to-text", form)).json());
  return { transcript: reply.transcript, language: reply.language_code };
}
