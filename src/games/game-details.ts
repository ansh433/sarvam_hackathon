import type { GameId } from "./game.ts";

export type GameDetails = {
  name: string;
  /** The painted signboard: half Hindi, half English, like a real one. */
  sign: { hindi: string; english: string };
  tagline: string;
  howToPlay: string;
  /** Sent with a result, to make a friend want to answer it. */
  dare: string;
  stepName: string;
  /** Phones ask for the microphone before the match, never in the middle of it. */
  needsMicrophone: boolean;
  perfectText: (perfectCount: number, stepCount: number) => string;
};

export const GAME_DETAILS: Record<GameId, GameDetails> = {
  "dhaba-rush": {
    name: "Dhaba Rush",
    sign: { hindi: "ढाबा", english: "Rush" },
    tagline: "Hungry customers. Three languages. One of you runs this dhaba.",
    howToPlay: "Hear the order, fill the plate, serve it first. A perfect plate earns a speed bonus.",
    dare: "I run this dhaba now. Think you can serve faster?",
    stepName: "Customer",
    needsMicrophone: false,
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} plates perfect`,
  },
  "ghar-kahan": {
    name: "Ghar Kahan?",
    sign: { hindi: "घर", english: "Kahan?" },
    tagline: "Maa is calling you home. Which state is she calling from?",
    howToPlay: "She says the same thing every time. Hear the language, then drop your pin on home.",
    dare: "Maa called me home from everywhere. Can you find your way?",
    stepName: "Call",
    needsMicrophone: false,
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} homes found`,
  },
  "ruko-mat": {
    name: "Ruko Mat!",
    sign: { hindi: "रुको", english: "Mat!" },
    tagline: "A surprise topic. One minute. Stop talking and you're out.",
    howToPlay:
      "Talk about the topic in any language. Go silent for two seconds and you're out. Work in the surprise words for extra points.",
    dare: "I couldn't stop talking. Bet you can't last as long.",
    stepName: "Topic",
    needsMicrophone: true,
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} full minutes`,
  },
};
