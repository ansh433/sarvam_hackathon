import type { LanguageCode } from "../languages.ts";

/** Where someone stands in the fair, in percent of its width and height. */
export type FairSpot = { x: number; y: number };

export type FairPerson = { clip: string; language: LanguageCode; spot: FairSpot };

export type FairSearch = {
  /** The lost person's voice, saved as its own file so its name doesn't give away who they are. */
  lostClip: string;
  lostPersonIndex: number;
  crowd: FairPerson[];
};

export type FairSearchView = { crowd: Omit<FairPerson, "language">[] };
export type FairMove = { personIndex: number };
export type FairAnswer = { lostPersonIndex: number; languages: LanguageCode[] };
