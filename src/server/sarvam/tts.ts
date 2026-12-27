import type { LanguageCode } from "../../games/languages.ts";
import { postToSarvam } from "./request.ts";
import { TTS_MODEL } from "./sarvam.config.ts";

export const tts = {
  /** Bulbul reads the text aloud. Returns an MP3. */
  async speak(input: { text: string; language: LanguageCode; voice: string; pace: number }): Promise<Uint8Array> {
    const response = await postToSarvam("/text-to-speech/stream", {
      model: TTS_MODEL,
      text: input.text,
      language_code: input.language,
      speaker: input.voice,
      pace: input.pace,
      output_audio_codec: "mp3",
    });
    return new Uint8Array(await response.arrayBuffer());
  },
};
