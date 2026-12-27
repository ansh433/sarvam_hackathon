import { z } from "zod";
import { PLAYER_FACES } from "../../../protocol/faces.ts";

export const MAX_NAME_LENGTH = 16;

export const createPlayerBodySchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  face: z.enum(PLAYER_FACES),
});
export type CreatePlayerInput = z.infer<typeof createPlayerBodySchema>;
