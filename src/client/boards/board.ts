import type { ComponentType } from "react";
import type { GameId } from "../../games/game.ts";
import type { SeatStepResult, SeatView } from "../../protocol/messages.ts";
import type { SpokenRun } from "../microphone.ts";
import { DhabaRushBoard } from "./DhabaRushBoard.tsx";
import { GharKahanBoard } from "./GharKahanBoard.tsx";
import { RukoMatBoard } from "./RukoMatBoard.tsx";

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
  onReplay: () => void;
};

// The server sends each game only its own shapes, so this is the one place that trusts the match.
export const BOARDS: Record<GameId, ComponentType<BoardProps<any, any, any>>> = {
  "dhaba-rush": DhabaRushBoard,
  "ghar-kahan": GharKahanBoard,
  "ruko-mat": RukoMatBoard,
};
