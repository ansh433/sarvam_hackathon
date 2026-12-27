/** Phones' clocks can be minutes off. Everything timed in a match uses the server's clock instead. */
let offsetMs = 0;
let bestRoundTripMs = Infinity;

/** The quickest reply had the least delay to guess at, so it wins. */
export function noteClockReply(sentAtMs: number, serverNowMs: number): void {
  const receivedAtMs = Date.now();
  const roundTripMs = receivedAtMs - sentAtMs;
  if (roundTripMs > bestRoundTripMs) return;
  bestRoundTripMs = roundTripMs;
  offsetMs = serverNowMs + roundTripMs / 2 - receivedAtMs;
}

export function forgetClockReplies(): void {
  bestRoundTripMs = Infinity;
}

export const getServerNowMs = (): number => Date.now() + offsetMs;
