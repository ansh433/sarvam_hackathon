import { Resvg } from "@resvg/resvg-js";
import { BRAND_NAME_HINDI } from "../../brand.ts";
import { placeCutout } from "../../design/art/bust.ts";
import { PLAYER_LOOKS } from "../../design/art/characters.ts";
import { drawFrame, drawGarland, drawStarburst, drawSunburst, FRAME_TILE, PAINT } from "../../design/art/ornament.ts";
import { GAME_COLORS } from "../../design/art/scenes.ts";
import type { StepOutcome } from "../../games/game.ts";
import { GAME_DETAILS } from "../../games/game-details.ts";
import type { Run } from "../runs/runs.types.ts";
import { outlineText } from "./lettering.ts";

export const CARD_SHAPES = ["link", "story"] as const;
/** "link" is the preview inside a chat. "story" fills a phone screen for a status or story. */
export type CardShape = (typeof CARD_SHAPES)[number];

export const LINK_CARD_SIZE = { width: 1200, height: 630 };
const STORY_CARD_SIZE = { width: 1080, height: 1920 };

const OUTCOME_COLORS: Record<StepOutcome, string> = { perfect: "#7be04a", partial: "#ffd400", missed: "#fff3d6" };

export function drawShareCard(run: Run, shape: CardShape): Buffer {
  const svg = shape === "link" ? drawLinkCard(run) : drawStoryCard(run);
  return new Resvg(svg).render().asPng();
}

function drawLinkCard(run: Run): string {
  const { width, height } = LINK_CARD_SIZE;
  const { background, rays, pop } = GAME_COLORS[run.gameId];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="${background}"/>
    ${drawSunburst(860, 330, 1100, 22, rays)}
    ${drawStarburst(860, 330, 290, 24, pop, 0.88)}${drawStarburst(860, 330, 256, 24, PAINT.yellow, 0.88)}
    ${placeCutout(PLAYER_LOOKS[run.player.face], 662, 128, 3.3)}
    ${drawSign(run, 330, 178, 116, 540)}
    ${drawPainted(String(run.totalPoints), 330, 404, 226, PAINT.yellow, pop)}
    ${placeOutcomes(run, 330, 474, 62)}
    ${drawRibbon(run.player.name, 860, 492, 460, 52)}
    <g transform="rotate(9 1010 158)">${drawPainted(BRAND_NAME_HINDI, 1010, 160, 82, "#fff", PAINT.blue)}</g>
    ${placeFrame(width, height, 25, 13)}
  </svg>`;
}

function drawStoryCard(run: Run): string {
  const { width, height } = STORY_CARD_SIZE;
  const { background, rays, pop } = GAME_COLORS[run.gameId];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="${background}"/>
    ${drawSunburst(540, 760, 1500, 26, rays)}
    ${drawGarland(40, 540, 90, 60, 13, 24)}${drawGarland(540, 1040, 90, 60, 13, 24)}
    ${drawPainted(BRAND_NAME_HINDI, 540, 348, 210, "#fff", PAINT.blue)}
    ${drawStarburst(540, 780, 400, 26, pop, 0.88)}${drawStarburst(540, 780, 354, 26, PAINT.yellow, 0.88)}
    ${placeCutout(PLAYER_LOOKS[run.player.face], 258, 480, 4.7)}
    ${drawRibbon(run.player.name, 540, 1020, 700, 76)}
    ${drawPainted(String(run.totalPoints), 540, 1420, 330, PAINT.yellow, pop)}
    ${placeOutcomes(run, 540, 1494, 96)}
    ${drawSign(run, 540, 1760, 150, 920)}
    ${placeFrame(width, height, 15, 27)}
  </svg>`;
}

/** Truck lettering: a dark outline with a solid coloured edge falling away below it. */
function drawPainted(
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  edgeColor: string,
  maxWidth = Infinity,
): string {
  const { path } = outlineText(text, "painted", size, maxWidth);
  const letters = (drop: number, fill: string, outline: string) =>
    `<path d="${path}" transform="translate(${x} ${y + drop * size})" fill="${fill}" stroke="${outline}" stroke-width="${size * 0.12}" stroke-linejoin="round" paint-order="stroke"/>`;
  const edge = [0.12, 0.09, 0.06, 0.03].map((drop) => letters(drop, edgeColor, edgeColor)).join("");
  return letters(0.16, PAINT.ink, PAINT.ink) + edge + letters(0, color, PAINT.ink);
}

function drawSign(run: Run, x: number, y: number, size: number, maxWidth: number): string {
  const { sign } = GAME_DETAILS[run.gameId];
  return drawPainted(`${sign.hindi} ${sign.english}`, x, y, size, "#fff", GAME_COLORS[run.gameId].pop, maxWidth);
}

function drawRibbon(name: string, centerX: number, y: number, maxWidth: number, fontSize: number): string {
  const height = fontSize * 1.6;
  const notch = height * 0.3;
  const lettering = outlineText(name, "name", fontSize, maxWidth - notch * 5);
  const width = lettering.width + notch * 5;
  return `<g transform="translate(${centerX} ${y})">
    <path d="M${-width / 2} 0h${width}l${-notch} ${height / 2}l${notch} ${height / 2}h${-width}l${notch} ${-height / 2}z" fill="#fff" stroke="${PAINT.ink}" stroke-width="7" stroke-linejoin="round"/>
    <path d="${lettering.path}" transform="translate(0 ${height / 2 + fontSize * 0.32})" fill="${PAINT.ink}"/></g>`;
}

/** The card's sides aren't exact multiples of the pattern, so the frame stretches by about one percent. */
const placeFrame = (width: number, height: number, columns: number, rows: number) =>
  `<svg width="${width}" height="${height}" viewBox="0 0 ${columns * FRAME_TILE} ${rows * FRAME_TILE}" preserveAspectRatio="none">${drawFrame(columns, rows)}</svg>`;

function placeOutcomes(run: Run, centerX: number, y: number, size: number): string {
  const gap = size * 0.22;
  const left = centerX - (run.stepScores.length * (size + gap) - gap) / 2;
  return run.stepScores
    .map(
      ({ outcome }, i) =>
        `<rect x="${left + i * (size + gap)}" y="${y}" width="${size}" height="${size}" rx="${size / 4}" fill="${OUTCOME_COLORS[outcome]}" stroke="${PAINT.ink}" stroke-width="${size * 0.08}"/>`,
    )
    .join("");
}

export const escapeXml = (text: string) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
