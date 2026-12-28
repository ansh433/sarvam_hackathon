import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button, CloseButton } from "../../design/Button.tsx";
import { Avatar } from "../../design/Drawing.tsx";
import { Signboard } from "../../design/Signboard.tsx";
import type { GameId } from "../../games/game.ts";
import type { RankingRow } from "../../protocol/messages.ts";
import { fetchRankings } from "../api.ts";

type Table = "today" | "duels";

const EMPTY_TEXT: Record<Table, string> = {
  today: "Nobody has played today's round yet. First place is open.",
  duels: "No live duels yet. Win one and you're at the top.",
};

type RankingsScreenProps = { gameId: GameId; myPlayerId: string | null; onPlay: () => void; onClose: () => void };

export function RankingsScreen({ gameId, myPlayerId, onPlay, onClose }: RankingsScreenProps) {
  const [table, setTable] = useState<Table>("today");
  const [rankings, setRankings] = useState<Record<Table, RankingRow[]> | "failed" | null>(null);

  useEffect(() => {
    fetchRankings(gameId).then(setRankings, () => setRankings("failed"));
  }, [gameId]);

  const rows = rankings === null || rankings === "failed" ? null : rankings[table];
  return (
    <main className={`screen rankings ${gameId}`}>
      <CloseButton onClick={onClose} label="Back" />
      <Signboard gameId={gameId} as="h1" />
      <div className="tabs" role="tablist">
        {(["today", "duels"] as const).map((choice) => (
          <button
            type="button"
            role="tab"
            key={choice}
            aria-selected={choice === table}
            onClick={() => setTable(choice)}
          >
            {choice === table && (
              <motion.i layoutId="tab" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
            )}
            <span>{choice === "today" ? "Today" : "Live duels"}</span>
          </button>
        ))}
      </div>
      {rankings === "failed" && <p className="problem">The table didn't load. Check your connection and come back.</p>}
      {rows?.length === 0 && <p className="lead">{EMPTY_TEXT[table]}</p>}
      <ol key={table}>
        {rows?.map(({ player, score, place }, i) => (
          <motion.li
            key={player.playerId}
            className={player.playerId === myPlayerId ? "mine" : ""}
            initial={{ x: -60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 24, delay: Math.min(i, 12) * 0.04 }}
          >
            <b>{place}</b>
            <Avatar face={player.face} />
            <span>{player.name}</span>
            <strong>{score}</strong>
          </motion.li>
        ))}
      </ol>
      <Button onClick={onPlay}>Play</Button>
    </main>
  );
}
