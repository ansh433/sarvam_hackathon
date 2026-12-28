import type { RukoMove, SurpriseWord } from "./ruko-mat.types.ts";

/** Words earn points only when every player's words could be checked. Otherwise one player's bad luck decides the match. */
export function areWordsChecked(moves: (RukoMove | null)[]): boolean {
  return moves.every((move) => move === null || move.wordsUsed !== null);
}

export const splitWords = (text: string): string[] =>
  text
    .normalize("NFC")
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Endings are allowed, so "cookers" counts for "cooker". */
export function wasSaid({ word, alsoWritten }: SurpriseWord, spokenWords: string[]): boolean {
  const spoken = ` ${spokenWords.join(" ")}`;
  return [word, ...alsoWritten].some((spelling) => spoken.includes(` ${splitWords(spelling).join(" ")}`));
}
