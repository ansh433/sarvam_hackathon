import { motion } from "motion/react";
import { type FormEvent, useEffect, useState } from "react";
import { useRecording } from "../../client/use-recording.ts";
import { drawPicture, SPOT_CENTERS } from "../../design/art/pictures.ts";
import { Button } from "../../design/Button.tsx";
import { Drawing } from "../../design/Drawing.tsx";
import type { BoardProps } from "../boards.ts";
import { findVoice, LEVEL_FRAME_MS } from "../speech.ts";
import { pickDescribingTip } from "./describing-tip.ts";
import { DESCRIBE_LIMIT_MS, isRuledOut } from "./kya-dekha.game.ts";
import type { DescribeAnswer, DescribeMove, Detail, Picture, PlacedThing } from "./kya-dekha.types.ts";

/** Handed over a moment early, so typing cut off by the clock still arrives. */
const TYPING_LIMIT_MS = DESCRIBE_LIMIT_MS + 5_000;

export function KyaDekhaBoard(props: BoardProps<Picture, never, DescribeAnswer>) {
  const { stepView: picture, answer, results, seats, myPlayerId, canMove, onSpeak, onType } = props;
  const [isTyping, setIsTyping] = useState(false);
  if (answer) {
    return (
      <DescriptionReview picture={picture} answer={answer} results={results} seats={seats} myPlayerId={myPlayerId} />
    );
  }
  return (
    <div className="picture-board">
      <PictureFrame picture={picture} />
      {isTyping ? (
        <TypedDescription canMove={canMove} onType={onType} />
      ) : (
        <SpokenDescription canMove={canMove} onSpeak={onSpeak} onChooseTyping={() => setIsTyping(true)} />
      )}
    </div>
  );
}

const PictureFrame = ({ picture }: { picture: Picture }) => (
  <motion.div
    className="picture-frame"
    initial={{ y: -140, rotate: -8, opacity: 0 }}
    animate={{ y: 0, rotate: -1, opacity: 1 }}
    transition={{ type: "spring", stiffness: 200, damping: 15 }}
  >
    <Drawing viewBox="0 0 400 400" art={drawPicture(picture)} />
  </motion.div>
);

const isTimeUp = (levels: number[]) => levels.length * LEVEL_FRAME_MS >= DESCRIBE_LIMIT_MS;

type SpokenDescriptionProps = Pick<BoardProps<Picture, never, DescribeAnswer>, "canMove" | "onSpeak"> & {
  onChooseTyping: () => void;
};

function SpokenDescription({ canMove, onSpeak, onChooseTyping }: SpokenDescriptionProps) {
  const { levels, isMicrophoneBlocked, finish } = useRecording({ canMove, onSpeak, isOver: isTimeUp });
  const secondsLeft = Math.ceil((DESCRIBE_LIMIT_MS - levels.length * LEVEL_FRAME_MS) / 1000);
  const isTalking = findVoice(levels).slice(-6).some(Boolean);
  const hasSent = !canMove && levels.length > 0;

  if (isMicrophoneBlocked) {
    return (
      <div className="describe-panel">
        <b>Your microphone is blocked</b>
        <Button onClick={onChooseTyping}>Type it instead</Button>
      </div>
    );
  }
  return (
    <div className="describe-panel">
      <div className="describe-status">
        <strong className="painted" role="timer" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}
        </strong>
        <div>
          <b>{hasSent ? "Checking what you said" : isTalking ? "Listening" : "Describe it aloud"}</b>
          <small>Place, things, colours, how many, where</small>
          <span className={`waves ${isTalking && !hasSent ? "" : "still"}`} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <i key={i} />
            ))}
          </span>
        </div>
      </div>
      <div className="describe-keys">
        <Button look="white" disabled={!canMove} onClick={onChooseTyping}>
          Type instead
        </Button>
        <Button disabled={!canMove} onClick={finish}>
          I'm done
        </Button>
      </div>
    </div>
  );
}

function TypedDescription({ canMove, onType }: Pick<BoardProps<Picture, never, DescribeAnswer>, "canMove" | "onType">) {
  const [text, setText] = useState("");
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLate(true), TYPING_LIMIT_MS);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (isLate && canMove) onType(text);
  }, [isLate, canMove, onType, text]);

  function submit(event: FormEvent) {
    event.preventDefault();
    onType(text);
  }

  return (
    <form className="describe-panel" onSubmit={submit}>
      <label htmlFor="description">
        <b>What do you see?</b>
        <small>Your keyboard's microphone works here too.</small>
      </label>
      <textarea
        id="description"
        rows={3}
        maxLength={1500}
        value={text}
        disabled={!canMove}
        placeholder="On the left there's a..."
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" disabled={!canMove || text.trim() === ""}>
        {canMove ? "I'm done" : "Checking"}
      </Button>
    </form>
  );
}

type DescriptionReviewProps = Pick<BoardProps<Picture, never, DescribeAnswer>, "results" | "seats" | "myPlayerId"> & {
  picture: Picture;
  answer: DescribeAnswer;
};

function DescriptionReview({ picture, answer, results, seats, myPlayerId }: DescriptionReviewProps) {
  // Only this game's own server code makes these moves.
  const descriptions = results.map(({ playerId, lastMove }) => ({
    seat: seats.find((seat) => seat.playerId === playerId)!,
    move: lastMove as DescribeMove | null,
  }));
  const mine = descriptions.find(({ seat }) => seat.playerId === myPlayerId)?.move;
  const rival = descriptions.find(({ seat }) => seat.playerId !== myPlayerId);
  const said = mine?.saidDetailIds ?? [];
  const isUnchecked = descriptions.some(({ move }) => move && move.saidDetailIds === null);
  const isDailyLimitReached = descriptions.some(({ move }) => move?.isDailyLimitReached);

  return (
    <div className="picture-review">
      <div className="picture-frame">
        <Drawing viewBox="0 0 400 400" art={drawPicture(picture)} />
        {!isUnchecked &&
          picture.things.map((placed, i) => (
            <DetailPin key={placed.spot} placed={placed} details={answer.details} said={said} order={i} />
          ))}
      </div>
      {isUnchecked ? (
        <p className="speaking-tip">
          {isDailyLimitReached
            ? "Today's listening is used up, so nobody scores this one. It's back after midnight, and typing always works."
            : "We couldn't listen this time, so nobody scores this one. \"Type instead\" always works, even with your keyboard's microphone."}
        </p>
      ) : (
        <>
          <h2>
            You said {said.length} of {answer.details.length} details
          </h2>
          {rival?.move?.saidDetailIds && (
            <p>
              {rival.seat.name} said {rival.move.saidDetailIds.length}
            </p>
          )}
        </>
      )}
      <ul className="detail-chips">
        {answer.details.map(({ id, label }) => (
          <li key={id} className={said.includes(id) ? "said" : ""}>
            {label}
          </li>
        ))}
      </ul>
      {!isUnchecked && <Lookalikes picture={picture} answer={answer} said={said} />}
      {!isUnchecked && <p className="speaking-tip">{pickDescribingTip(answer.details, said)}</p>}
    </div>
  );
}

type DetailPinProps = { placed: PlacedThing; details: Detail[]; said: string[]; order: number };

/** Sits on each thing: a tick when everything about it was said, otherwise how much was. */
function DetailPin({ placed, details, said, order }: DetailPinProps) {
  const about = details.filter(({ id }) => id.split(":")[1] === placed.thing);
  const saidCount = about.filter(({ id }) => said.includes(id)).length;
  const isComplete = saidCount === about.length;
  const { x, y } = SPOT_CENTERS[placed.spot];
  const PIN_RISE = placed.spot.startsWith("sky") ? 0 : 44;
  return (
    <motion.b
      className={`detail-pin ${isComplete ? "complete" : saidCount === 0 ? "none" : ""}`}
      style={{ left: `${x / 4}%`, top: `${(y - PIN_RISE) / 4}%` }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2 + order * 0.14, type: "spring", stiffness: 420, damping: 14 }}
    >
      {isComplete ? "✓" : `${saidCount}/${about.length}`}
    </motion.b>
  );
}

function Lookalikes({ picture, answer, said }: { picture: Picture; answer: DescribeAnswer; said: string[] }) {
  const ruledOut = answer.lookalikes.map(({ differsIn }) => isRuledOut(differsIn, said));
  const leftCount = ruledOut.filter((isOut) => !isOut).length;
  return (
    <section className="lookalikes">
      <h3>{leftCount === 0 ? "Nobody could mix it up!" : "Could a stranger find your picture?"}</h3>
      <div>
        <figure className="original">
          <Drawing viewBox="0 0 400 400" art={drawPicture(picture)} />
          <figcaption>Yours</figcaption>
        </figure>
        {answer.lookalikes.map((lookalike, i) => (
          <figure key={i} className={ruledOut[i] ? "ruled-out" : ""}>
            <Drawing viewBox="0 0 400 400" art={drawPicture(lookalike.picture)} />
            {ruledOut[i] && (
              <motion.svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                initial={{ scale: 2.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.9 + i * 0.25, duration: 0.18 }}
              >
                <path d="M14 14L86 86M86 14L14 86" stroke="#d9141e" strokeWidth="13" strokeLinecap="round" />
              </motion.svg>
            )}
            <figcaption>{ruledOut[i] ? "Crossed off" : "Could be this"}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
