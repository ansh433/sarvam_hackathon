export const PLACES = ["beach", "market", "village", "hills"] as const;
export type Place = (typeof PLACES)[number];

export const COLORS = ["red", "blue", "green", "yellow", "pink"] as const;
export type Color = (typeof COLORS)[number];

export const SKY_THINGS = ["sun", "kite", "balloon", "bird"] as const;
export const GROUND_THINGS = ["cow", "dog", "elephant", "auto", "bus", "bicycle", "umbrella", "tree"] as const;
export type Thing = (typeof SKY_THINGS)[number] | (typeof GROUND_THINGS)[number];

/** Two in the sky, three on the ground. */
export const SPOTS = ["sky-left", "sky-right", "left", "middle", "right"] as const;
export type Spot = (typeof SPOTS)[number];

export type PlacedThing = {
  thing: Thing;
  spot: Spot;
  count: number;
  /** Null for things that come in one colour, like a cow. */
  color: Color | null;
};
export type Picture = { place: Place; things: PlacedThing[] };

/** Each lookalike differs from the picture in one way. */
export type PictureStep = { picture: Picture; lookalikes: Picture[] };

export type DetailKind = "place" | "thing" | "position" | "color" | "count";
export type Detail = {
  id: string;
  kind: DetailKind;
  /** What the player should have said, such as "The kite is red". */
  label: string;
};

/** Worked out by the server from what the player said. Phones never send this themselves. */
export type DescribeMove = {
  /** Null when Saaras couldn't be asked. */
  saidDetailIds: string[] | null;
  isDailyLimitReached: boolean;
};

export type LookalikeAnswer = { picture: Picture; differsIn: string[] };
export type DescribeAnswer = { details: Detail[]; lookalikes: LookalikeAnswer[] };
