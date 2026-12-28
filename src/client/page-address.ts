import { usePathname } from "next/navigation";
import { findGameId, getPath, type Page, readPage } from "./pages.ts";

export function useOpenPage(): Page {
  return readPage(usePathname());
}

export function openPage(page: Page): void {
  scrollTo(0, 0);
  // Next.js follows the address, so this moves between screens without dropping the live connection.
  history.pushState(null, "", getPath(page));
}

/** Reads a friend's duel link and drops it from the address, so a refresh doesn't start the same duel again. */
export function takeRoomLink() {
  const opened = readPage(location.pathname);
  if (opened.name !== "room") return null;
  // Links made by hand may not name the game.
  const gameId = findGameId(new URLSearchParams(location.search).get("game"));
  history.replaceState(null, "", "/");
  return { roomCode: opened.roomCode, gameId };
}
