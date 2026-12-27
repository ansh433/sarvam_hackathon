import { z } from "zod";
import type { LanguageCode } from "../../games/languages.ts";
import { postToSarvam } from "./request.ts";
import { TRANSLATE_MODEL } from "./sarvam.config.ts";

const translationSchema = z.object({ translated_text: z.string().min(1) });

export const translator = {
  /** Translates English into how people talk at home, not how newspapers write. */
  async translate(englishText: string, language: LanguageCode): Promise<string> {
    const response = await postToSarvam("/translate", {
      model: TRANSLATE_MODEL,
      input: englishText,
      source_language_code: "en-IN",
      target_language_code: language,
      speaker_gender: "Female",
      mode: "modern-colloquial",
    });
    return translationSchema.parse(await response.json()).translated_text;
  },
};
