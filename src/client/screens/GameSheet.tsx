import { motion } from "motion/react";
import { GAME_SCENES } from "../../design/art/scenes.ts";
import { Button, CloseButton } from "../../design/Button.tsx";
import { Scene } from "../../design/Drawing.tsx";
import { Signboard } from "../../design/Signboard.tsx";
import type { GameId } from "../../games/game.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";

export type WayToPlay = "daily" | "stranger" | "friend";

type GameSheetProps = { gameId: GameId; onPlay: (way: WayToPlay) => void; onClose: () => void };

export function GameSheet({ gameId, onPlay, onClose }: GameSheetProps) {
  const { howToPlay, trains, howToWin, microphone } = GAME_DETAILS[gameId];
  return (
    <main className={`screen sheet ${gameId}`}>
      <div className="sheet-art">
        <Scene art={GAME_SCENES[gameId]} />
        <CloseButton onClick={onClose} label="Back to all games" />
      </div>
      <motion.div
        className="sheet-body"
        initial={{ y: 240 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 240, damping: 24 }}
      >
        <Signboard gameId={gameId} as="h1" />
        <dl className="rules">
          <div>
            <dt>What you do</dt>
            <dd>{howToPlay}</dd>
          </div>
          <div>
            <dt>What it trains</dt>
            <dd>{trains}</dd>
          </div>
          <div>
            <dt>How you win</dt>
            <dd>{howToWin}</dd>
          </div>
        </dl>
        {microphone !== "unused" && (
          <p className="privacy">Sarvam listens for the words. We don't keep your voice unless you share it.</p>
        )}
        <div className="ways">
          <Button onClick={() => onPlay("daily")}>
            Play today's round
            <small>Everyone gets the same one. Your first try counts.</small>
          </Button>
          <Button look="white" onClick={() => onPlay("friend")}>
            Duel a friend live
            <small>Send a link and play the moment they open it.</small>
          </Button>
          <Button look="ghost" onClick={() => onPlay("stranger")}>
            Find me a rival
            <small>Whoever is around right now.</small>
          </Button>
        </div>
      </motion.div>
    </main>
  );
}
