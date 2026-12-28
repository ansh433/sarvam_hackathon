import type { Color, Place, Spot, Thing } from "./kya-dekha.types.ts";

/**
 * Every way a player might say something in English, Hindi or Hinglish. Endings are allowed on words
 * of four letters or more, so "kites" and "पतंगें" need no entry of their own.
 */
type Named = { name: string; words: string[] };

export const PLACE_WORDS: Record<Place, Named> = {
  beach: {
    name: "a beach",
    words: [
      "beach",
      "sea",
      "seaside",
      "ocean",
      "samundar",
      "samudra",
      "समुद्र",
      "समंदर",
      "समुंदर",
      "बीच",
      "sand",
      "ret",
      "रेत",
    ],
  },
  market: {
    name: "a market",
    words: [
      "market",
      "bazaar",
      "bazar",
      "बाज़ार",
      "बाजार",
      "मार्केट",
      "shop",
      "dukan",
      "dukaan",
      "दुकान",
      "street",
      "sadak",
      "सड़क",
    ],
  },
  village: {
    name: "a village",
    words: [
      "village",
      "gaon",
      "gaanv",
      "gaav",
      "गांव",
      "गाँव",
      "field",
      "farm",
      "khet",
      "खेत",
      "hut",
      "jhopdi",
      "झोपड़ी",
      "विलेज",
    ],
  },
  hills: {
    name: "the hills",
    words: ["hill", "hills", "mountain", "pahad", "pahaad", "पहाड़", "पहाड", "पर्वत", "snow", "barf", "बर्फ", "माउंटेन"],
  },
};

export const THING_WORDS: Record<Thing, Named & { plural: string }> = {
  sun: { name: "sun", plural: "suns", words: ["sun", "sunny", "suraj", "sooraj", "सूरज", "सूर्य"] },
  kite: { name: "kite", plural: "kites", words: ["kite", "patang", "पतंग", "काइट"] },
  balloon: {
    name: "balloon",
    plural: "balloons",
    words: [
      "balloon",
      "baloon",
      "gubbara",
      "gubbare",
      "gubara",
      "gubare",
      "gubbaara",
      "gubbaare",
      "ghubara",
      "ghubare",
      "गुब्बार",
      "ग़ुब्बार",
      "गुबार",
      "बलून",
      "बैलून",
    ],
  },
  bird: {
    name: "bird",
    plural: "birds",
    words: [
      "bird",
      "chidiya",
      "chidia",
      "chiriya",
      "pakshi",
      "चिड़िया",
      "चिडिया",
      "पक्षी",
      "पंछी",
      "panchi",
      "parinda",
      "crow",
      "बर्ड",
    ],
  },
  cow: {
    name: "cow",
    plural: "cows",
    words: ["cow", "cows", "gaay", "gai", "gaye", "गाय", "गाये", "गायें", "गायों", "काउ"],
  },
  dog: {
    name: "dog",
    plural: "dogs",
    words: ["dog", "dogs", "puppy", "kutta", "kutte", "kuta", "kute", "kutton", "कुत्ता", "कुत्ते", "कुत्तों", "डॉग"],
  },
  elephant: {
    name: "elephant",
    plural: "elephants",
    words: ["elephant", "hathi", "hatthi", "haathi", "हाथी", "एलीफेंट", "एलिफेंट"],
  },
  auto: {
    name: "auto",
    plural: "autos",
    words: ["auto", "autorickshaw", "rickshaw", "riksha", "ऑटो", "ऑटोरिक्शा", "रिक्शा", "tuktuk"],
  },
  bus: { name: "bus", plural: "buses", words: ["bus", "buses", "बस", "बसें", "बसे"] },
  bicycle: {
    name: "bicycle",
    plural: "bicycles",
    words: ["bicycle", "cycle", "bike", "saikil", "saikal", "साइकिल", "साईकिल", "साइकल", "बाइसाइकिल"],
  },
  umbrella: {
    name: "umbrella",
    plural: "umbrellas",
    words: [
      "umbrella",
      "chhata",
      "chhate",
      "chhaata",
      "chhaate",
      "chata",
      "chate",
      "chaata",
      "chaate",
      "chatri",
      "chhatri",
      "छाता",
      "छाते",
      "छतरी",
      "छतरि",
      "अम्ब्रेला",
      "अंब्रेला",
    ],
  },
  tree: {
    name: "tree",
    plural: "trees",
    words: ["tree", "ped", "pedh", "pedon", "paed", "पेड़", "पेड़ों", "पेड", "palm", "coconut", "nariyal", "नारियल", "ट्री"],
  },
};

export const COLOR_WORDS: Record<Color, string[]> = {
  red: ["red", "laal", "lal", "लाल", "रेड"],
  blue: ["blue", "neela", "neeli", "neele", "nila", "nili", "nile", "नीला", "नीली", "नीले", "ब्लू"],
  green: ["green", "hara", "hari", "hare", "हरा", "हरी", "हरे", "ग्रीन"],
  yellow: ["yellow", "peela", "peeli", "peele", "pila", "pili", "pile", "पीला", "पीली", "पीले", "येलो"],
  pink: ["pink", "gulabi", "गुलाबी", "पिंक"],
};

export const COUNT_WORDS: Record<number, string[]> = {
  2: ["2", "२", "two", "do", "दो", "pair", "couple", "dono", "दोनों"],
  3: ["3", "३", "three", "teen", "तीन", "teenon", "तीनों"],
  4: ["4", "४", "four", "char", "chaar", "चार", "चारों"],
};

export const POSITION_WORDS: Record<"left" | "middle" | "right", string[]> = {
  left: ["left", "baayen", "baye", "bayen", "baaye", "बाएं", "बाएँ", "बायें", "बाईं", "बायीं", "लेफ्ट", "लेफ़्ट"],
  middle: ["middle", "center", "centre", "beech", "bich", "beechon", "बीच", "बीचों", "सेंटर", "मिडल", "between"],
  right: ["right", "daayen", "daye", "dayen", "daaye", "दाएं", "दाएँ", "दायें", "दाईं", "दायीं", "राइट"],
};

export const POSITION_OF_SPOT: Record<Spot, "left" | "middle" | "right"> = {
  "sky-left": "left",
  "sky-right": "right",
  left: "left",
  middle: "middle",
  right: "right",
};
