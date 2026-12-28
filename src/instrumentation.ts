/** Next.js calls this once when a server starts, on every host. */
export async function register(): Promise<void> {
  // Imported here because Next.js also builds this file for a runtime that has no disk or sockets.
  if (process.env.NEXT_RUNTIME === "nodejs") await (await import("./shared/db.ts")).prepareDatabase();
}
