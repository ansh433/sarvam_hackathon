const kept = globalThis as unknown as Record<symbol, unknown>;

/**
 * Next.js bundles API routes apart from server.ts, so a plain module variable would exist twice:
 * once for uploads and once for the live connections. Kept here, both see the same one.
 */
export function keepOnServer<T>(name: string, create: () => T): T {
  const key = Symbol.for(`ho-jaye.${name}`);
  kept[key] ??= create();
  return kept[key] as T;
}
