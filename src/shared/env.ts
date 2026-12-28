import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1).default("postgres://postgres:postgres@localhost:5432/hojaye"),
  /** The address people open, used in shared links. Render sets its own. */
  PUBLIC_URL: z.url().optional(),
  RENDER_EXTERNAL_URL: z.url().optional(),
  /** A cloud session's network can add the real key itself, so a missing one isn't an error here. */
  SARVAM_API_KEY: z.string().min(1).default("added-by-network"),
  /** The most player speech Saaras may be sent in one day. An hour costs about ₹30. 0 turns it off. */
  SPEECH_MINUTES_PER_DAY: z.coerce.number().min(0).default(60),
});

// A line left empty in .env means "not set".
const setVariables = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== ""));

export const env = envSchema.parse(setVariables);
export const publicUrl = env.PUBLIC_URL ?? env.RENDER_EXTERNAL_URL ?? `http://localhost:${env.PORT}`;
