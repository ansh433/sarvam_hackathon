/** Kept on this phone until the player chooses to share one or closes the app. */

type KeptRecording = { matchId: string; recording: Blob; sampleCount: number };
let kept: KeptRecording | null = null;

/** Keeps only the longest talk of the latest match. */
export function keepIfLongest(candidate: KeptRecording): void {
  const isLonger = kept?.matchId !== candidate.matchId || candidate.sampleCount > kept.sampleCount;
  if (isLonger) kept = candidate;
}

export const findMyRecording = (matchId: string): Blob | null => (kept?.matchId === matchId ? kept.recording : null);
