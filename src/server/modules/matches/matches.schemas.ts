import { z } from "zod";
import { GAME_IDS } from "../../../games/game.ts";
import { ROOM_CODE_LENGTH } from "./rooms.ts";

/** Every message a phone may send. Anything else is refused at the socket. */
export const phoneMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("sign_in"), token: z.string().min(1) }),
  z.object({ type: z.literal("check_clock"), sentAtMs: z.number() }),
  z.object({ type: z.literal("join_queue"), gameId: z.enum(GAME_IDS) }),
  z.object({ type: z.literal("leave_queue") }),
  z.object({ type: z.literal("play_recording"), gameId: z.enum(GAME_IDS) }),
  z.object({ type: z.literal("play_daily"), gameId: z.enum(GAME_IDS) }),
  z.object({ type: z.literal("accept_dare"), runId: z.uuid() }),
  z.object({ type: z.literal("open_room"), gameId: z.enum(GAME_IDS) }),
  z.object({ type: z.literal("join_room"), roomCode: z.string().length(ROOM_CODE_LENGTH) }),
  z.object({
    type: z.literal("submit_move"),
    matchId: z.uuid(),
    stepIndex: z.number().int().min(0),
    /** A move resent after a dropped connection counts once. */
    moveId: z.uuid(),
    /** Parsed by the game itself. */
    move: z.unknown(),
  }),
  z.object({ type: z.literal("ready_for_next"), matchId: z.uuid(), stepIndex: z.number().int().min(0) }),
  z.object({ type: z.literal("leave_match"), matchId: z.uuid() }),
]);

export const speechParamsSchema = z.object({ matchId: z.uuid(), stepIndex: z.coerce.number().int().min(0) });

export type PhoneMessage = z.input<typeof phoneMessageSchema>;
