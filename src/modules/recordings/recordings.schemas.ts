import { z } from "zod";

/** What phones record: WebM on Android, MP4 on iPhones. */
export const audioTypeSchema = z.enum(["audio/webm", "audio/mp4"]);
export type AudioType = z.infer<typeof audioTypeSchema>;
