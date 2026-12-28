import { motion } from "motion/react";
import { BRAND_NAME, BRAND_NAME_HINDI } from "../../brand.ts";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { drawLotus, drawPeacock, drawStarburst, drawSunburst, PAINT } from "../../design/art/ornament.ts";
import { GAME_SCENES } from "../../design/art/scenes.ts";
import { AUTO_ART, NIMBU_MIRCHI_ART, STREET_ART } from "../../design/art/street.ts";
import { Button } from "../../design/Button.tsx";
import { Avatar, Bust, Drawing, Scene } from "../../design/Drawing.tsx";
import { HornButton } from "../../design/HornButton.tsx";
import { Signboard } from "../../design/Signboard.tsx";
import { effects } from "../../design/sound.ts";
import { GAME_IDS, type GameId } from "../../games/game.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";
import { PLAYER_FACES } from "../../protocol/faces.ts";
import type { PublicPlayer } from "../../protocol/messages.ts";

type HomeScreenProps = {
  player: PublicPlayer | null;
  onChooseGame: (gameId: GameId) => void;
  onOpenRankings: (gameId: GameId) => void;
  onOpenProfile: () => void;
};

const HERO_ART =
  drawSunburst(200, 170, 420, 22, "#ff3d95") +
  drawStarburst(200, 150, 172, 26, PAINT.blue, 0.9) +
  drawStarburst(200, 150, 154, 26, PAINT.yellow, 0.9);

const PEACOCK_ART = drawPeacock(104, 148, 1);
const LOTUS_ART = drawLotus(60, 62, 1);

export function HomeScreen({ player, onChooseGame, onOpenRankings, onOpenProfile }: HomeScreenProps) {
  return (
    <main className="home">
      <header className="home-top">
        <Drawing className="hero-art" viewBox="0 0 400 340" art={HERO_ART} fit="slice" />
        {player && (
          <button type="button" className="me-chip" onClick={onOpenProfile}>
            <Avatar face={player.face} />
            {player.name}
          </button>
        )}
        <Drawing className="nimbu left" viewBox="0 0 60 130" art={NIMBU_MIRCHI_ART} />
        {!player && <Drawing className="nimbu right" viewBox="0 0 60 130" art={NIMBU_MIRCHI_ART} />}

        <motion.h1
          aria-label={BRAND_NAME}
          initial={{ scale: 0, rotate: -16 }}
          animate={{ scale: 1, rotate: -3 }}
          whileTap={{ scale: 1.12, rotate: 5 }}
          onTapStart={effects.right}
          transition={{ type: "spring", stiffness: 260, damping: 11 }}
        >
          <span className="painted" aria-hidden="true">
            {BRAND_NAME_HINDI}
          </span>
        </motion.h1>
        <motion.div
          className="ribbon"
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.25 }}
        >
          {BRAND_NAME}
        </motion.div>

        <div className="hero-birds">
          <motion.div
            initial={{ x: -140 }}
            animate={{ x: 0 }}
            transition={{ type: "spring", stiffness: 130, damping: 14, delay: 0.3 }}
          >
            <Drawing viewBox="0 0 170 152" art={PEACOCK_ART} />
          </motion.div>
          <Drawing className="hero-lotus" viewBox="0 0 120 80" art={LOTUS_ART} />
          <motion.div
            initial={{ x: 140, scaleX: -1 }}
            animate={{ x: 0, scaleX: -1 }}
            transition={{ type: "spring", stiffness: 130, damping: 14, delay: 0.3 }}
          >
            <Drawing viewBox="0 0 170 152" art={PEACOCK_ART} />
          </motion.div>
        </div>
      </header>

      <p className="promise">Send a friend one link. One minute later, one of you is better at hearing India.</p>

      <div className="matchboxes">
        {GAME_IDS.map((gameId, i) => {
          const { tagline, trains } = GAME_DETAILS[gameId];
          return (
            <motion.section
              key={gameId}
              className={`matchbox ${gameId}`}
              initial={{ y: 90, rotate: i % 2 ? 5 : -5 }}
              whileInView={{ y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ type: "spring", stiffness: 170, damping: 14 }}
            >
              <div className="matchbox-art">
                <Scene art={GAME_SCENES[gameId]} />
              </div>
              <Signboard gameId={gameId} />
              <p>{tagline}</p>
              <p className="trains">{trains}</p>
              <div className="matchbox-actions">
                <HornButton hint="Tap to play" onClick={() => onChooseGame(gameId)} />
                <Button look="white" onClick={() => onOpenRankings(gameId)}>
                  Today's table
                </Button>
              </div>
            </motion.section>
          );
        })}
      </div>

      <footer className="street">
        <p className="painted">सुनो मगर प्यार से</p>
        <small>Listen, but with love</small>
        <div className="stamps">
          {PLAYER_FACES.map((face, i) => (
            <motion.div
              key={face}
              className="stamp"
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              whileTap={{ scale: 1.2, rotate: 8 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 320, damping: 14, delay: i * 0.05 }}
            >
              <Bust look={PLAYER_LOOKS[face]} />
            </motion.div>
          ))}
        </div>
        <div className="street-view">
          <Drawing viewBox="0 0 800 230" art={STREET_ART} />
          <Drawing className="auto" viewBox="0 0 120 92" art={AUTO_ART} />
        </div>
      </footer>
    </main>
  );
}
