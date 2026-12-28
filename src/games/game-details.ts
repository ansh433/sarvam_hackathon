import type { GameId } from "./game.ts";

export type GameDetails = {
  name: string;
  /** The painted signboard: half Hindi, half English, like a real one. */
  sign: { hindi: string; english: string };
  tagline: string;
  howToPlay: string;
  /** The skill a player leaves with, said the way they would say it. */
  trains: string;
  howToWin: string;
  /** Sent with a result, to make a friend want to answer it. */
  dare: string;
  stepName: string;
  /** Phones ask for the microphone before the match, never in the middle of it. */
  microphone: "unused" | "helpful" | "required";
  perfectText: (perfectCount: number, stepCount: number) => string;
};

export const GAME_DETAILS: Record<GameId, GameDetails> = {
  "dhaba-rush": {
    name: "Dhaba Rush",
    sign: { hindi: "ढाबा", english: "Rush" },
    tagline: "Hungry customers. Three languages. One of you runs this dhaba.",
    howToPlay: "Hear the order, fill the plate, serve it first. A perfect plate earns a speed bonus.",
    trains: "Catching numbers and food names in languages you don't speak.",
    howToWin: "The right plate earns points. The right plate served fast earns more.",
    dare: "I run this dhaba now. Think you can serve faster?",
    stepName: "Customer",
    microphone: "unused",
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} plates perfect`,
  },
  "ghar-kahan": {
    name: "Ghar Kahan?",
    sign: { hindi: "घर", english: "Kahan?" },
    tagline: "Maa is calling you home. Which state is she calling from?",
    howToPlay: "She says the same thing every time. Hear the language, then drop your pin on home.",
    trains: "Telling India's languages apart by ear.",
    howToWin: "The closer your pin is to home, the more points. Dead on and fast wins.",
    dare: "Maa called me home from everywhere. Can you find your way?",
    stepName: "Call",
    microphone: "unused",
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} homes found`,
  },
  "ruko-mat": {
    name: "Ruko Mat!",
    sign: { hindi: "रुको", english: "Mat!" },
    tagline: "A surprise topic. One minute. Stop talking and you're out.",
    howToPlay:
      "Talk about the topic in any language. Go silent for two seconds and you're out. Work in the surprise words for extra points.",
    trains: "Speaking without preparation, and without freezing.",
    howToWin: "Every second you keep talking counts, plus 100 points for each surprise word.",
    dare: "I couldn't stop talking. Bet you can't last as long.",
    stepName: "Topic",
    microphone: "required",
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} full minutes`,
  },
  "scam-ya-sach": {
    name: "Scam Ya Sach?",
    sign: { hindi: "स्कैम", english: "Ya Sach?" },
    tagline: "The bank is calling. Or is it?",
    howToPlay: "Hang up the moment you hear the trick. But some calls are real, so hear those to the end.",
    trains: "Spotting a phone scam before it costs you.",
    howToWin: "Hang up during the trick for full points. Too early or too late earns less.",
    dare: "These calls are fake, but the tricks are real. Try them before a real one rings.",
    stepName: "Call",
    microphone: "unused",
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} calls judged right`,
  },
  "mele-mein": {
    name: "Mele Mein",
    sign: { hindi: "मेले", english: "Mein" },
    tagline: "Maa is lost in a dark mela. Find her by her voice.",
    howToPlay: "Hear Maa once. Then drag your torch through the crowd and follow her language. You get one guess.",
    trains: "Following one voice through noise, by its language.",
    howToWin: "Find the right person. The faster you are, the more it's worth.",
    dare: "I found Maa in the mela. I need your ears.",
    stepName: "Search",
    microphone: "unused",
    perfectText: (perfectCount, stepCount) => `Maa found ${perfectCount} of ${stepCount} times`,
  },
  "kya-dekha": {
    name: "Kya Dekha?",
    sign: { hindi: "क्या", english: "Dekha?" },
    tagline: "You can see it. Can you say it?",
    howToPlay:
      "Look at the picture and describe it aloud, in Hindi, English or both. Say what's there, what colour, how many and where.",
    trains: "Describing something so clearly that a stranger could picture it.",
    howToWin:
      "Every detail you say earns points. Say enough to tell the picture apart from its three lookalikes for more.",
    dare: "I described this picture better than you will. Try it.",
    stepName: "Picture",
    microphone: "helpful",
    perfectText: (perfectCount, stepCount) => `${perfectCount} of ${stepCount} pictures impossible to mix up`,
  },
};
