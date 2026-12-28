import { GAME_DETAILS } from "../games/game-details.ts";
import type { GameId, StepOutcome, StepScore } from "../games/game.ts";

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

const OUTCOME_SQUARES: Record<StepOutcome, string> = { perfect: "🟩", partial: "🟨", missed: "⬜" };

export const getDareUrl = (runId: string) => `${location.origin}/r/${runId}`;
/** Carries the game so the friend's phone can ask for the microphone before the duel starts. */
export const getRoomUrl = (roomCode: string, gameId: GameId) => `${location.origin}/room/${roomCode}?game=${gameId}`;

export function writeDareText(gameId: GameId, totalPoints: number, stepScores: StepScore[]): string {
  const squares = stepScores.map(({ outcome }) => OUTCOME_SQUARES[outcome]).join("");
  return `${GAME_DETAILS[gameId].name}: ${totalPoints}\n${squares}\n${GAME_DETAILS[gameId].dare}`;
}

/** Opens the phone's share sheet, or copies the message where there isn't one. */
export async function shareLink(text: string, url: string): Promise<ShareOutcome> {
  const hasShareSheet = typeof navigator.share === "function";
  if (hasShareSheet) return openShareSheet({ text, url });
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}

export const canShareImages = (): boolean =>
  navigator.canShare?.({ files: [new File([], "card.png", { type: "image/png" })] }) ?? false;

export async function shareImage(image: Blob): Promise<ShareOutcome> {
  return openShareSheet({ files: [new File([image], "ho-jaye.png", { type: "image/png" })] });
}

async function openShareSheet(content: ShareData): Promise<ShareOutcome> {
  try {
    await navigator.share(content);
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}
