import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Button, CloseButton } from "../../design/Button.tsx";
import { Avatar, Bust } from "../../design/Drawing.tsx";
import { TrafficLight } from "../../design/TrafficLight.tsx";
import { GAME_DETAILS } from "../../games/game-details.ts";
import { PLAYER_FACES } from "../../protocol/faces.ts";
import type { PublicPlayer } from "../../protocol/messages.ts";
import { getServerNowMs } from "../server-clock.ts";
import type { Lobby } from "../server-state.ts";
import { getRoomUrl, type ShareOutcome, shareLink } from "../share.ts";

const NEXT_FACE_MS = 340;

type WaitingScreenProps = { lobby: Lobby; me: PublicPlayer; onPlayRecording: () => void; onCancel: () => void };

export function WaitingScreen({ lobby, me, onPlayRecording, onCancel }: WaitingScreenProps) {
  const gameClass = lobby.kind === "waiting_for_host" ? "dhaba-rush" : lobby.gameId;
  return (
    <main className={`screen waiting ${gameClass}`}>
      <CloseButton onClick={onCancel} label="Stop waiting" />
      <div className="waiting-pair">
        <Avatar face={me.face} />
        <TrafficLight light="red" />
        {lobby.kind === "waiting_for_host" ? <Avatar face={lobby.host.face} /> : <ShufflingFaces />}
      </div>
      {lobby.kind === "queue" && <QueueStatus lobby={lobby} onPlayRecording={onPlayRecording} />}
      {lobby.kind === "room" && <RoomInvite lobby={lobby} me={me} />}
      {lobby.kind === "waiting_for_host" && (
        <>
          <h1>You're in!</h1>
          <p className="lead">
            {lobby.host.name} stepped out, probably to send you this link. The duel starts when they're back.
          </p>
        </>
      )}
    </main>
  );
}

/** Rolls through faces like a slot machine until someone real lands. */
function ShufflingFaces() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const shuffling = setInterval(() => setIndex((current) => (current + 1) % PLAYER_FACES.length), NEXT_FACE_MS);
    return () => clearInterval(shuffling);
  }, []);
  return (
    <span className="avatar shuffling">
      <motion.span
        key={index}
        initial={{ y: "-100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 24 }}
      >
        <Bust look={PLAYER_LOOKS[PLAYER_FACES[index]!]} />
      </motion.span>
    </span>
  );
}

function QueueStatus({
  lobby,
  onPlayRecording,
}: {
  lobby: Extract<Lobby, { kind: "queue" }>;
  onPlayRecording: () => void;
}) {
  const [waitMs] = useState(() => Math.max(0, lobby.recordingAtMs - getServerNowMs()));

  useEffect(() => {
    const giveUp = setTimeout(onPlayRecording, waitMs);
    return () => clearTimeout(giveUp);
  }, [waitMs, onPlayRecording]);

  return (
    <>
      <h1>Looking for a rival</h1>
      <p className="lead">If nobody's around, you'll race someone's saved run instead.</p>
      <div className="wait-bar">
        <motion.i
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: waitMs / 1000, ease: "linear" }}
        />
      </div>
      <Button look="white" onClick={onPlayRecording}>
        Race a saved run now
      </Button>
    </>
  );
}

function RoomInvite({ lobby, me }: { lobby: Extract<Lobby, { kind: "room" }>; me: PublicPlayer }) {
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);
  const url = getRoomUrl(lobby.roomCode, lobby.gameId);
  const { name } = GAME_DETAILS[lobby.gameId];

  async function sendInvite() {
    setOutcome(await shareLink(`${me.name} vs you, live in ${name}. One minute. Ho jaye?`, url));
  }

  return (
    <>
      <h1>Who's brave enough?</h1>
      <p className="lead">The duel starts the moment your friend opens the link. You can switch apps to send it.</p>
      <p className="room-link">{url.replace(/^https?:\/\/|\?.*$/g, "")}</p>
      <Button onClick={sendInvite}>{outcome === "copied" ? "Link copied!" : "Send the link"}</Button>
      {outcome === "failed" && <p className="problem">Couldn't share from here. Copy the link above instead.</p>}
    </>
  );
}
