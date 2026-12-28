import { GAME_IDS, type GameId } from "../games/game.ts";

/** The address is the only record of which page is open, so back, refresh and shared links all work. */
export type Page =
  | { name: "home" }
  | { name: "game"; gameId: GameId }
  | { name: "rankings"; gameId: GameId }
  | { name: "dare"; runId: string }
  | { name: "room"; roomCode: string }
  | { name: "profile" };

export function readPage(pathname: string): Page {
  const [, first, second, third] = pathname.split("/");
  const gameId = findGameId(second);
  if (first === "games" && gameId) return { name: third === "rankings" ? "rankings" : "game", gameId };
  if (first === "r" && second) return { name: "dare", runId: second };
  if (first === "room" && second) return { name: "room", roomCode: second };
  if (first === "me") return { name: "profile" };
  return { name: "home" };
}

export function getPath(page: Page): string {
  switch (page.name) {
    case "home":
      return "/";
    case "game":
      return `/games/${page.gameId}`;
    case "rankings":
      return `/games/${page.gameId}/rankings`;
    case "dare":
      return `/r/${page.runId}`;
    case "room":
      return `/room/${page.roomCode}`;
    case "profile":
      return "/me";
    default: {
      const unhandled: never = page;
      throw new Error(`Unhandled page: ${JSON.stringify(unhandled)}`);
    }
  }
}

export const findGameId = (value: string | null | undefined): GameId | null =>
  GAME_IDS.find((gameId) => gameId === value) ?? null;
