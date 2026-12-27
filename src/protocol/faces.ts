export const PLAYER_FACES = ["meera", "arjun", "kabir", "diya", "rohan", "zoya", "bittu", "ammu"] as const;
export type PlayerFace = (typeof PLAYER_FACES)[number];
