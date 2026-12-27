import type { LanguageCode } from "../languages.ts";

export const FOOD_IDS = ["chai", "samosa", "roti", "lassi", "dosa", "idli"] as const;
export type FoodId = (typeof FOOD_IDS)[number];

/** How many of each food. A food that isn't listed wasn't ordered. */
export type Plate = Partial<Record<FoodId, number>>;

export const MAX_OF_ONE_FOOD = 9;

export type DhabaOrder = {
  clip: string;
  language: LanguageCode;
  customer: string;
  plate: Plate;
  spokenText: string;
  englishText: string;
  /** Shown while playing, so a new language is hard but not hopeless. */
  numberHints: string[];
};

export type DhabaOrderView = Pick<DhabaOrder, "language" | "customer" | "numberHints">;
export type DhabaMove = { plate: Plate };
export type DhabaAnswer = Pick<DhabaOrder, "plate" | "spokenText" | "englishText">;
