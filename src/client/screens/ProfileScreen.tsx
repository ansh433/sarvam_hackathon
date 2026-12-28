import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { CloseButton } from "../../design/Button.tsx";
import { CountUp } from "../../design/CountUp.tsx";
import { Bust } from "../../design/Drawing.tsx";
import { LANGUAGE_NAMES } from "../../games/languages.ts";
import type { PlayerProfile } from "../../protocol/messages.ts";
import { fetchMyProfile } from "../api.ts";

export function ProfileScreen({ token, onClose }: { token: string; onClose: () => void }) {
  const [profile, setProfile] = useState<PlayerProfile | "failed" | null>(null);

  useEffect(() => {
    fetchMyProfile(token).then(setProfile, () => setProfile("failed"));
  }, [token]);

  if (profile === null) return <main className="screen profile" aria-busy="true" />;
  if (profile === "failed") {
    return (
      <main className="screen profile">
        <CloseButton onClick={onClose} label="Back" />
        <p className="problem">Your page didn't load. Check your connection and come back.</p>
      </main>
    );
  }

  const { player, dayStreak, winCount, runCount } = profile;
  const languages = profile.languages
    .map(({ language, correctCount, attemptCount }) => ({
      language,
      percent: Math.round((correctCount / attemptCount) * 100),
    }))
    .sort((a, b) => b.percent - a.percent);
  return (
    <main className="screen profile">
      <CloseButton onClick={onClose} label="Back" />
      <div className="profile-face">
        <Bust look={PLAYER_LOOKS[player.face]} />
      </div>
      <h1>{player.name}</h1>
      <dl className="stats">
        <Stat label={dayStreak === 1 ? "day in a row" : "days in a row"} value={dayStreak} />
        <Stat label={winCount === 1 ? "win" : "wins"} value={winCount} />
        <Stat label={runCount === 1 ? "match" : "matches"} value={runCount} />
      </dl>
      <section className="ear">
        <h2>What your ear knows</h2>
        {languages.length === 0 && <p className="lead">Play a round and your languages show up here.</p>}
        {languages.map(({ language, percent }, i) => (
          <div key={language} className="ear-row">
            <span>{LANGUAGE_NAMES[language]}</span>
            <div className="ear-bar">
              <motion.i
                initial={{ scaleX: 0 }}
                animate={{ scaleX: percent / 100 }}
                transition={{ type: "spring", stiffness: 90, damping: 15, delay: 0.2 + i * 0.07 }}
              />
            </div>
            <b>{percent}%</b>
          </div>
        ))}
      </section>
    </main>
  );
}

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div>
    <dd>
      <CountUp value={value} />
    </dd>
    <dt>{label}</dt>
  </div>
);
