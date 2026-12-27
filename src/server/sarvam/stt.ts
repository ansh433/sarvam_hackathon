import { z } from "zod";
import { postToSarvam } from "./request.ts";
import { STT_MODEL } from "./sarvam.config.ts";

const transcriptSchema = z.object({ transcript: z.string(), language_code: z.string().nullable() });

export const stt = {
  /** Saaras listens without being told the language, so its answer can check a recording. */
  async listen(mp3: Uint8Array): Promise<{ transcript: string; language: string | null }> {
    const form = new FormData();
    form.set("file", new Blob([Uint8Array.from(mp3)], { type: "audio/mpeg" }), "clip.mp3");
    form.set("model", STT_MODEL);
    form.set("mode", "transcribe");
    form.set("language_code", "unknown");
    const reply = transcriptSchema.parse(await (await postToSarvam("/speech-to-text", form)).json());
    return { transcript: reply.transcript, language: reply.language_code };
  },
};
