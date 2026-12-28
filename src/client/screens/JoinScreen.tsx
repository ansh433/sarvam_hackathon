import { motion } from "motion/react";
import { type FormEvent, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Button, CloseButton } from "../../design/Button.tsx";
import { Bust } from "../../design/Drawing.tsx";
import { effects } from "../../design/sound.ts";
import { PLAYER_FACES, type PlayerFace } from "../../protocol/faces.ts";
import { createPlayer } from "../api.ts";

const MAX_NAME_LENGTH = 16;

type JoinScreenProps = { onJoined: (token: string) => void; onClose: () => void };

export function JoinScreen({ onJoined, onClose }: JoinScreenProps) {
  const [name, setName] = useState("");
  const [face, setFace] = useState<PlayerFace>(() => PLAYER_FACES[Math.floor(Math.random() * PLAYER_FACES.length)]!);
  const [status, setStatus] = useState<"editing" | "saving" | "failed">("editing");

  async function join(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || status === "saving") return;
    setStatus("saving");
    try {
      const { token } = await createPlayer(name.trim(), face);
      effects.right();
      onJoined(token);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <main className="screen join">
      <CloseButton onClick={onClose} label="Back" />
      <motion.div
        key={face}
        className="join-face"
        initial={{ scale: 0.7, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 340, damping: 13 }}
      >
        <Bust look={PLAYER_LOOKS[face]} />
      </motion.div>
      <form onSubmit={join}>
        <label htmlFor="player-name">What should rivals call you?</label>
        <input
          id="player-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_NAME_LENGTH}
          placeholder="Your name"
          autoComplete="nickname"
          enterKeyHint="go"
        />
        <div className="face-choices" role="radiogroup" aria-label="Your face">
          {PLAYER_FACES.map((choice, i) => (
            <motion.button
              type="button"
              role="radio"
              key={choice}
              aria-checked={choice === face}
              aria-label={`Face ${i + 1}`}
              onClick={() => {
                effects.tap();
                setFace(choice);
              }}
              whileTap={{ scale: 0.86 }}
              animate={{ y: choice === face ? -6 : 0 }}
            >
              <Bust look={PLAYER_LOOKS[choice]} />
            </motion.button>
          ))}
        </div>
        {status === "failed" && (
          <p className="problem" role="alert">
            That didn't save. Check your connection and try again.
          </p>
        )}
        <Button type="submit" disabled={!name.trim() || status === "saving"}>
          {status === "saving" ? "One second" : "Ho jaye!"}
        </Button>
      </form>
    </main>
  );
}
