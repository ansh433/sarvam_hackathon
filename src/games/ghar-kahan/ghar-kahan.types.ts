import type { LanguageCode } from "../languages.ts";
import type { StateCode } from "./state-map.ts";

export type GharCall = {
  clip: string;
  language: LanguageCode;
  /** Some languages are home in more than one state. Any of them is right. */
  homeStates: StateCode[];
  englishText: string;
};

/** Nothing to see: the voice is the whole question. */
export type GharCallView = null;
export type GharMove = { stateCode: StateCode };
export type GharAnswer = Pick<GharCall, "language" | "homeStates" | "englishText">;
