import { motion } from "motion/react";
import { PLAYER_LOOKS } from "../../art/characters.ts";
import { GAME_SCENES } from "../../art/scenes.ts";
import { BRAND_NAME } from "../../brand.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";
import { GAME_IDS, type GameId } from "../../games/game.ts";
import type { PublicPlayer } from "../../protocol/messages.ts";
import { PLAYER_FACES } from "../../protocol/faces.ts";
import { Button } from "../parts/Button.tsx";
import { Avatar, Bust, Scene } from "../parts/Drawing.tsx";
import { effects } from "../sound.ts";

type HomeScreenProps = {
  player: PublicPlayer | null;
  onChooseGame: (gameId: GameId) => void;
  onOpenRankings: (gameId: GameId) => void;
  onOpenProfile: () => void;
};

export function HomeScreen({ player, onChooseGame, onOpenRankings, onOpenProfile }: HomeScreenProps) {
  return (
    <main className="home">
      <header className="home-top">
        {player && (
          <button type="button" className="me-chip" onClick={onOpenProfile}>
            <Avatar face={player.face} />
            {player.name}
          </button>
        )}
        <h1 aria-label={BRAND_NAME}>
          {[...BRAND_NAME].map((letter, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={{ y: -160, rotate: i % 2 ? 24 : -24 }}
              animate={{ y: 0, rotate: i % 2 ? 3 : -3 }}
              whileTap={{ y: -26, rotate: 14, scale: 1.15 }}
              onTapStart={() => effects.addFood(i)}
              transition={{ type: "spring", stiffness: 300, damping: 11, delay: i * 0.055 }}
            >
              {letter === " " ? "\u00a0" : letter}
            </motion.span>
          ))}
        </h1>
        <p>Send a friend one link. One minute later, one of you is better at hearing India.</p>
        <div className="crowd">
          {PLAYER_FACES.map((face, i) => (
            <motion.div
              key={face}
              initial={{ y: 130 }}
              animate={{ y: i % 2 ? 14 : 0 }}
              whileTap={{ y: -20 }}
              transition={{ type: "spring", stiffness: 210, damping: 13, delay: 0.35 + i * 0.05 }}
            >
              <Bust look={PLAYER_LOOKS[face]} />
            </motion.div>
          ))}
        </div>
      </header>

      {GAME_IDS.map((gameId) => {
        const { name, tagline } = GAME_DETAILS[gameId];
        return (
          <motion.section
            key={gameId}
            className={`poster ${gameId}`}
            initial="away"
            whileInView="near"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.div
              className="poster-art"
              variants={{ away: { scale: 1.18 }, near: { scale: 1 } }}
              transition={{ type: "spring", stiffness: 90, damping: 14 }}
            >
              <Scene art={GAME_SCENES[gameId]} />
            </motion.div>
            <div className="poster-text">
              <h2>{name}</h2>
              <p>{tagline}</p>
              <div className="poster-actions">
                <Button
                  onClick={() => {
                    effects.tap();
                    onChooseGame(gameId);
                  }}
                >
                  Play
                </Button>
                <Button look="ghost" onClick={() => onOpenRankings(gameId)}>
                  Today's table
                </Button>
              </div>
            </div>
          </motion.section>
        );
      })}
    </main>
  );
}
