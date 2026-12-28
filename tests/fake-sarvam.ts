/**
 * Stands in for Sarvam so that running or testing the app never spends credits.
 * Load it before the server: node --import ./tests/fake-sarvam.ts server.ts
 */
export const HEARD_WORDS =
  "I see a beach with two red kites, a dog on the left and a yellow umbrella on the right. My mango met a pressure cooker at the cricket";

const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const { hostname, pathname } = new URL(input instanceof Request ? input.url : input);
  if (hostname !== "api.sarvam.ai") return realFetch(input, init);
  if (pathname === "/speech-to-text") return Response.json({ transcript: HEARD_WORDS, language_code: "en-IN" });
  return Response.json({ error: `The stand-in has no answer for ${pathname}` }, { status: 501 });
};
