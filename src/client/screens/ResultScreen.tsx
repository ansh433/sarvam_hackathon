import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { type PointerEvent, useEffect, useState } from "react";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { Button, CloseButton } from "../../design/Button.tsx";
import { CountUp } from "../../design/CountUp.tsx";
import { throwPetals } from "../../design/celebrate.ts";
import { Bust } from "../../design/Drawing.tsx";
import { OutcomeTiles } from "../../design/OutcomeTiles.tsx";
import { RivalRecording, ShareMyRecording } from "../../design/Recordings.tsx";
import { effects } from "../../design/sound.ts";
import type { StepScore } from "../../games/game.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";
import { LANGUAGE_NAMES } from "../../games/languages.ts";
import type { DailyPlace, FinishedMatch, MatchView } from "../../protocol/messages.ts";
import { getShareCardUrl } from "../api.ts";
import { findMyRecording } from "../my-recordings.ts";
import { canShareImages, getDareUrl, type ShareOutcome, shareImage, shareLink, writeDareText } from "../share.ts";

type ResultScreenProps = {
  match: MatchView;
  result: FinishedMatch;
  myPlayerId: string;
  onPlayAgain: () => void;
  onOpenRankings: () => void;
  onClose: () => void;
};

export function ResultScreen({ match, result, myPlayerId, onPlayAgain, onOpenRankings, onClose }: ResultScreenProps) {
  const mine = result.standings.find((standing) => standing.playerId === myPlayerId)!;
  const theirs = result.standings.find((standing) => standing.playerId !== myPlayerId)!;
  const outcome =
    mine.totalPoints === theirs.totalPoints ? "tie" : mine.totalPoints > theirs.totalPoints ? "won" : "lost";
  const rival = match.seats.find((seat) => seat.playerId !== myPlayerId)!;
  const myRecording = findMyRecording(match.matchId);
  const perfectCount = mine.stepScores.filter((score) => score.outcome === "perfect").length;

  useEffect(() => {
    scrollTo(0, 0);
    if (outcome === "won") {
      effects.win();
      throwPetals();
    } else effects.lose();
  }, [outcome]);

  return (
    <main className={`screen result ${match.gameId} ${outcome}`}>
      <div className="result-top">
        <CloseButton onClick={onClose} label="Back to all games" />
        <div className="rays" aria-hidden="true" />
        <motion.h1
          initial={{ scale: 0, rotate: -14 }}
          animate={{ scale: 1, rotate: outcome === "won" ? -4 : 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 12 }}
        >
          <span className="painted">{{ won: "जीत!", lost: "उफ़!", tie: "बराबर!" }[outcome]}</span>
          <small className="ribbon">
            {{ won: "You won", lost: `${rival.name} got you`, tie: "Dead heat" }[outcome]}
          </small>
        </motion.h1>
        <div className="finalists">
          {[mine, theirs].map((standing, i) => {
            const seat = match.seats.find((candidate) => candidate.playerId === standing.playerId)!;
            const isBest = standing.totalPoints >= Math.max(mine.totalPoints, theirs.totalPoints);
            return (
              <motion.div
                key={seat.playerId}
                className={isBest ? "best" : ""}
                initial={{ y: 160 }}
                animate={{ y: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.12 * i }}
              >
                <div className="stamp">
                  <Bust look={PLAYER_LOOKS[seat.face]} mood={isBest ? "happy" : "upset"} />
                </div>
                <p>
                  {i === 0 ? "You" : seat.name}
                  <b>
                    <CountUp value={standing.totalPoints} durationSeconds={1.3} />
                  </b>
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      <section className="result-body">
        <OutcomeTiles stepScores={mine.stepScores} />
        <p className="lead">{GAME_DETAILS[match.gameId].perfectText(perfectCount, match.stepCount)}</p>
        <EarNote stepScores={mine.stepScores} />
        {result.dailyPlace && <DailyPlaceNote dailyPlace={result.dailyPlace} onOpenRankings={onOpenRankings} />}
        {result.ratingChange !== null && (
          <p className="note">
            Duel rating {result.ratingChange >= 0 ? "up" : "down"} <b>{Math.abs(result.ratingChange)}</b>
          </p>
        )}
        {result.rivalRecordingRunId && <RivalRecording runId={result.rivalRecordingRunId} name={rival.name} />}
        {myRecording && <ShareMyRecording runId={result.runId} recording={myRecording} />}
        <DareCard match={match} runId={result.runId} totalPoints={mine.totalPoints} stepScores={mine.stepScores} />
        <Button look="ghost" onClick={onPlayAgain}>
          Play again
        </Button>
      </section>
    </main>
  );
}

/** Names what the player's ear got right and what it should practise. */
function EarNote({ stepScores }: { stepScores: StepScore[] }) {
  const marks = stepScores.flatMap((score) => score.skillMarks);
  const missed = new Set(marks.filter((mark) => !mark.isCorrect).map((mark) => mark.language));
  const heard = [...new Set(marks.map((mark) => mark.language))];
  return (
    <ul className="ear-chips" aria-label="Languages you heard">
      {heard.map((language, i) => (
        <motion.li
          key={language}
          className={missed.has(language) ? "practise" : "known"}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: 1.1 + i * 0.08 }}
        >
          {LANGUAGE_NAMES[language]}
          <small>{missed.has(language) ? "practise" : "got it"}</small>
        </motion.li>
      ))}
    </ul>
  );
}

function DailyPlaceNote({ dailyPlace, onOpenRankings }: { dailyPlace: DailyPlace; onOpenRankings: () => void }) {
  return (
    <button type="button" className="note" onClick={onOpenRankings}>
      {dailyPlace.status === "ranked" ? (
        <>
          You're <b>#{dailyPlace.place}</b> of {dailyPlace.playerCount} today. See the table
        </>
      ) : (
        "Your first try today is the one on the table. See it"
      )}
    </button>
  );
}

type DareCardProps = { match: MatchView; runId: string; totalPoints: number; stepScores: StepScore[] };

function DareCard({ match, runId, totalPoints, stepScores }: DareCardProps) {
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome | null>(null);
  const storyImage = useStoryImage(runId);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const spring = { stiffness: 180, damping: 14 };
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-14, 14]), spring);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [12, -12]), spring);

  function tilt(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.x) / box.width - 0.5);
    pointerY.set((event.clientY - box.y) / box.height - 0.5);
  }
  function settle() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const { gameId } = match;
  return (
    <div className="dare">
      <h2>Now make someone beat it</h2>
      <motion.div
        className="dare-card"
        style={{ rotateX, rotateY }}
        onPointerMove={tilt}
        onPointerLeave={settle}
        onPointerUp={settle}
        initial={{ y: 90, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 150, damping: 15 }}
      >
        <img
          src={getShareCardUrl(runId, "link")}
          width="1200"
          height="630"
          alt={`Your card: ${totalPoints} in ${GAME_DETAILS[gameId].name}`}
        />
      </motion.div>
      <Button
        onClick={async () => {
          effects.submit();
          setShareOutcome(await shareLink(writeDareText(gameId, totalPoints, stepScores), getDareUrl(runId)));
        }}
      >
        {shareOutcome === "copied" ? "Copied! Paste it to them" : "Dare a friend"}
        <small>They play the exact same round against your run.</small>
      </Button>
      {shareOutcome === "failed" && <p className="problem">Couldn't share from here. Your link: {getDareUrl(runId)}</p>}
      {storyImage &&
        (canShareImages() ? (
          <Button look="white" onClick={() => void shareImage(storyImage)}>
            Post it as a story
          </Button>
        ) : (
          <a className="button white" href={getShareCardUrl(runId, "story")} download="ho-jaye.png">
            Save the story image
          </a>
        ))}
    </div>
  );
}

/** Loaded before it's needed: phones refuse to open the share sheet if a download comes after the tap. */
function useStoryImage(runId: string): Blob | null {
  const [image, setImage] = useState<Blob | null>(null);
  useEffect(() => {
    let isCurrent = true;
    fetch(getShareCardUrl(runId, "story"))
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => isCurrent && setImage(blob))
      .catch(() => undefined); // The button just doesn't appear. The link still works.
    return () => {
      isCurrent = false;
    };
  }, [runId]);
  return image;
}
