import type { PlayerFace } from "../../protocol/faces.ts";
import type { LanguageCode } from "../languages.ts";

/** The moment inside the call when the caller asks for what they really want. */
export type TrickMoment = { startsAtMs: number; endsAtMs: number };

export type PhoneCall = {
  clip: string;
  clipMs: number;
  language: LanguageCode;
  callerName: string;
  callerFace: PlayerFace;
  /** Null when the call is genuine. */
  trick: TrickMoment | null;
  trickName: string;
  /** One line worth remembering when a real call like this comes. */
  lesson: string;
};

export type PhoneCallView = Pick<PhoneCall, "callerName" | "callerFace" | "clipMs">;
export type ScamMove = { action: "hung_up" | "heard_to_end" };
export type ScamAnswer = Pick<PhoneCall, "trick" | "trickName" | "lesson" | "clipMs">;
