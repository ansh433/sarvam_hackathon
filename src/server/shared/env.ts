import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/hojaye"),
  /** The address people open, used in shared links. Falls back to the request's host. */
  PUBLIC_URL: z.url().or(z.literal("")).optional(),
});

export const env = envSchema.parse(process.env);
