"use client";
import { type ReactNode, useState } from "react";
import { MAA_LOOK } from "../../design/art/characters.ts";
import { FOOD_ART } from "../../design/art/food.ts";
import { drawGarland, drawLotus, drawMarigold, drawPeacock } from "../../design/art/ornament.ts";
import { GAME_SCENES } from "../../design/art/scenes.ts";
import { Button } from "../../design/Button.tsx";
import { CountUp } from "../../design/CountUp.tsx";
import { throwPetals } from "../../design/celebrate.ts";
import { Avatar, Bust, Drawing, Food, Scene } from "../../design/Drawing.tsx";
import { HornButton } from "../../design/HornButton.tsx";
import { OutcomeTiles } from "../../design/OutcomeTiles.tsx";
import { Signboard } from "../../design/Signboard.tsx";
import { type Light, TrafficLight } from "../../design/TrafficLight.tsx";
import type { FoodId } from "../../games/dhaba-rush/dhaba-rush.types.ts";
import { GAME_IDS } from "../../games/game.ts";
import { PLAYER_FACES } from "../../protocol/faces.ts";

const SHARED_COLORS = [
  { token: "--gold", use: "The street, and the one thing to press" },
  { token: "--ink", use: "Every outline, and text on light" },
  { token: "--paper", use: "Cards that hold reading" },
  { token: "--right", use: "A right answer, nothing else" },
];
const NEXT_LIGHT: Record<Light, Light> = { red: "yellow", yellow: "green", green: "red" };

/** Every piece the screens are built from, drawn by the same code the games use. */
export function DesignSystem() {
  const [light, setLight] = useState<Light>("red");
  const [score, setScore] = useState(0);

  return (
    <main className="design-page">
      <h1 className="painted">Design system</h1>
      <p className="lead">
        Indian street signs, truck art and matchboxes. Loud colour, ink outlines, and everything you can press looks
        like it can be pressed.
      </p>

      <Section title="Colour" rule="Each game owns one background. Gold and ink are shared by all of them.">
        <ul className="swatches">
          {SHARED_COLORS.map(({ token, use }) => (
            <li key={token}>
              <i style={{ background: `var(${token})` }} />
              <b>{token}</b>
              {use}
            </li>
          ))}
        </ul>
        <ul className="swatches">
          {GAME_IDS.map((gameId) => (
            <li key={gameId} className={gameId}>
              <i style={{ background: "linear-gradient(90deg, var(--bg) 50%, var(--deep) 50% 75%, var(--pop) 75%)" }} />
              <b>.{gameId}</b>
              --bg, --deep, --pop
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Lettering" rule="Modak is for names and scores. Baloo 2 is for everything people read.">
        <p className="painted design-letters">हो जाए 1200</p>
        <p className="lead">Baloo 2 reads the same in English and हिन्दी.</p>
      </Section>

      <Section title="Game signs" rule="One word in Hindi, one in English, the way shops paint them.">
        <div className="design-signs">
          {GAME_IDS.map((gameId) => (
            <article key={gameId} className={gameId}>
              <Scene art={GAME_SCENES[gameId]} />
              <Signboard gameId={gameId} />
            </article>
          ))}
        </div>
      </Section>

      <Section title="Buttons" rule="One gold button per screen. Each sits on a solid edge and sinks when pressed.">
        <div className="design-stack ruko-mat">
          <HornButton hint="Enters any game, and honks" onClick={() => undefined} />
          <Button onClick={() => setScore(score + 250)}>The main thing to do</Button>
          <Button look="white">The other choice</Button>
          <Button look="ghost">A quiet way out</Button>
        </div>
      </Section>

      <Section title="The start" rule="Red while waiting, yellow when a rival is found, green to go. In every game.">
        <div className="design-start">
          <TrafficLight light={light} />
          <Button look="white" onClick={() => setLight(NEXT_LIGHT[light])}>
            Change the light
          </Button>
        </div>
      </Section>

      <Section title="People" rule="Players pick a face. Maa is always Maa.">
        <div className="design-row">
          {PLAYER_FACES.map((face) => (
            <Avatar key={face} face={face} />
          ))}
        </div>
        <div className="design-people">
          <Bust look={MAA_LOOK} isTalking />
          <Bust look={MAA_LOOK} mood="upset" />
        </div>
      </Section>

      <Section title="Things and ornaments" rule="Drawn in code, so they stay sharp and can move.">
        <div className="design-row">
          {(Object.keys(FOOD_ART) as FoodId[]).map((food) => (
            <Food key={food} food={food} />
          ))}
        </div>
        <Drawing
          viewBox="0 0 400 130"
          art={
            drawGarland(10, 390, 14, 26, 13, 11) +
            drawMarigold(60, 85, 28) +
            drawLotus(150, 100, 0.75) +
            drawPeacock(290, 95, 0.7)
          }
        />
      </Section>

      <Section title="Rewards" rule="Points roll, tiles flip, petals fall. Only a win gets petals.">
        <p className="painted design-letters">
          <CountUp value={score} />
        </p>
        <OutcomeTiles
          stepScores={[
            { points: 1000, outcome: "perfect", skillMarks: [] },
            { points: 400, outcome: "partial", skillMarks: [] },
            { points: 0, outcome: "missed", skillMarks: [] },
          ]}
        />
        <div className="design-start">
          <Button onClick={() => setScore(score + 250)}>Add points</Button>
          <Button look="white" onClick={throwPetals}>
            Throw petals
          </Button>
        </div>
      </Section>
    </main>
  );
}

function Section({ title, rule, children }: { title: string; rule: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      <p>{rule}</p>
      {children}
    </section>
  );
}
