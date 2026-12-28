import type { Game, GameId } from "./game.ts";
import { dhabaRush } from "./dhaba-rush/dhaba-rush.game.ts";
import { gharKahan } from "./ghar-kahan/ghar-kahan.game.ts";
import { rukoMat } from "./ruko-mat/ruko-mat.game.ts";

// The engine passes steps and moves through without looking inside, and each game only
// ever receives what its own schemas parsed. `any` marks that one hand-over point.
export type AnyGame = Game<any, any, any, any>;

export const GAMES: Record<GameId, AnyGame> = {
  "dhaba-rush": dhabaRush,
  "ghar-kahan": gharKahan,
  "ruko-mat": rukoMat,
};
