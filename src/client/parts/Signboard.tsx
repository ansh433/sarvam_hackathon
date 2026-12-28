import { GAME_DETAILS } from "../../games/game-details.ts";
import type { GameId } from "../../games/game.ts";

/** A game's name painted the way shop signs are: one word in Hindi, one in English. */
export function Signboard({ gameId, as: Heading = "h2" }: { gameId: GameId; as?: "h1" | "h2" }) {
  const { name, sign } = GAME_DETAILS[gameId];
  return (
    <Heading className="signboard" aria-label={name}>
      <span className="painted" aria-hidden="true">
        {sign.hindi}
      </span>
      <span className="painted english" aria-hidden="true">
        {sign.english}
      </span>
    </Heading>
  );
}
