import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Button, CloseButton } from "../../design/Button.tsx";
import { CountUp } from "../../design/CountUp.tsx";
import { Bust } from "../../design/Drawing.tsx";
import { HornButton } from "../../design/HornButton.tsx";
import { OutcomeTiles } from "../../design/OutcomeTiles.tsx";
import type { GameId } from "../../games/game.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";
import type { SharedRun } from "../../protocol/messages.ts";
import { fetchSharedRun } from "../api.ts";

type LoadedRun =
  { status: "loading" } | { status: "ready"; run: SharedRun } | { status: "missing" } | { status: "failed" };

/** The first thing a new person ever sees: a friend's face, their score, and one button. */
export function DareScreen({
  runId,
  onAccept,
  onClose,
}: {
  runId: string;
  onAccept: (gameId: GameId) => void;
  onClose: () => void;
}) {
  const [loaded, setLoaded] = useState<LoadedRun>({ status: "loading" });

  useEffect(() => {
    fetchSharedRun(runId)
      .then((run) => setLoaded(run ? { status: "ready", run } : { status: "missing" }))
      .catch(() => setLoaded({ status: "failed" }));
  }, [runId]);

  if (loaded.status === "loading") return <main className="screen join" aria-busy="true" />;
  if (loaded.status !== "ready") {
    return (
      <main className="screen join">
        <h1>{loaded.status === "missing" ? "This dare is gone" : "That didn't load"}</h1>
        <p className="lead">
          {loaded.status === "missing"
            ? "The link may be incomplete. You can still play today's round."
            : "Check your connection and open the link again."}
        </p>
        <Button onClick={onClose}>See the games</Button>
      </main>
    );
  }

  const { gameId, player, totalPoints, stepScores } = loaded.run;
  const { name, dare, howToPlay } = GAME_DETAILS[gameId];
  return (
    <main className={`screen dare-landing ${gameId}`}>
      <CloseButton onClick={onClose} label="See all games" />
      <div className="dare-face">
        <div className="rays" aria-hidden="true" />
        <motion.div
          initial={{ y: 260 }}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
        >
          <Bust look={PLAYER_LOOKS[player.face]} />
        </motion.div>
      </div>
      <div className="dare-words">
        <motion.p
          className="dare-quote"
          initial={{ scale: 0, rotate: -8 }}
          animate={{ scale: 1, rotate: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.35 }}
        >
          {dare}
        </motion.p>
        <h1>
          {player.name} scored <CountUp value={totalPoints} durationSeconds={1.2} />
        </h1>
        <OutcomeTiles stepScores={stepScores} />
        <p className="lead">
          <b>{name}</b>
          <br />
          {howToPlay}
        </p>
        <HornButton hint={`Beat ${player.name}. One minute, sound on, no sign-up`} onClick={() => onAccept(gameId)} />
      </div>
    </main>
  );
}
