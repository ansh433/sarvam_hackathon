import type { ComponentType } from "react";
import type { SpokenRun } from "../client/microphone.ts";
import type { SeatStepResult, SeatView } from "../protocol/messages.ts";
import { DhabaRushBoard } from "./dhaba-rush/DhabaRushBoard.tsx";
import type { GameId } from "./game.ts";
import { GharKahanBoard } from "./ghar-kahan/GharKahanBoard.tsx";
import { KyaDekhaBoard } from "./kya-dekha/KyaDekhaBoard.tsx";
import { MeleMeinBoard } from "./mele-mein/MeleMeinBoard.tsx";
import { RukoMatBoard } from "./ruko-mat/RukoMatBoard.tsx";
import { ScamYaSachBoard } from "./scam-ya-sach/ScamYaSachBoard.tsx";

/** The match screen owns scores, timer, voices and "next". A board draws one step and reports a move. */
export type BoardProps<StepView, Move, Answer> = {
  stepView: StepView;
  /** Null while playing. */
  answer: Answer | null;
  results: SeatStepResult[];
  seats: SeatView[];
  myPlayerId: string;
  isSpeaking: boolean;
  /** False before the voice starts and after the player's move. */
  canMove: boolean;
  onMove: (move: Move) => void;
  /** In games played by talking, this replaces onMove. */
  onSpeak: (run: SpokenRun) => void;
  /** The same thing typed, in games where that is just as fair. */
  onType: (text: string) => void;
  onReplay: () => void;
};

// The server sends each game only its own shapes, so this is the one place that trusts the match.
// biome-ignore lint/suspicious/noExplicitAny: see above
export const BOARDS: Record<GameId, ComponentType<BoardProps<any, any, any>>> = {
  "dhaba-rush": DhabaRushBoard,
  "ghar-kahan": GharKahanBoard,
  "ruko-mat": RukoMatBoard,
  "scam-ya-sach": ScamYaSachBoard,
  "mele-mein": MeleMeinBoard,
  "kya-dekha": KyaDekhaBoard,
};
