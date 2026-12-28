import { dhabaRush } from "./dhaba-rush/dhaba-rush.game.ts";
import type { Game, GameId } from "./game.ts";
import { gharKahan } from "./ghar-kahan/ghar-kahan.game.ts";
import { kyaDekha } from "./kya-dekha/kya-dekha.game.ts";
import { meleMein } from "./mele-mein/mele-mein.game.ts";
import { rukoMat } from "./ruko-mat/ruko-mat.game.ts";
import { scamYaSach } from "./scam-ya-sach/scam-ya-sach.game.ts";

// The engine passes steps and moves through without looking inside, and each game only
// ever receives what its own schemas parsed. `any` marks that one hand-over point.
// biome-ignore lint/suspicious/noExplicitAny: see above
export type AnyGame = Game<any, any, any, any>;

export const GAMES: Record<GameId, AnyGame> = {
  "dhaba-rush": dhabaRush,
  "ghar-kahan": gharKahan,
  "ruko-mat": rukoMat,
  "scam-ya-sach": scamYaSach,
  "mele-mein": meleMein,
  "kya-dekha": kyaDekha,
};
