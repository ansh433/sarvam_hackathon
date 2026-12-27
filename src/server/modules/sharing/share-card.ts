import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { drawBust } from "../../../art/bust.ts";
import { PLAYER_LOOKS } from "../../../art/characters.ts";
import { GAME_COLORS, GAME_SCENES } from "../../../art/scenes.ts";
import { BRAND_NAME } from "../../../brand.ts";
import { GAME_DETAILS } from "../../../games/game-details.ts";
import type { StepOutcome } from "../../../games/game.ts";
import type { Run } from "../runs/runs.types.ts";

export const CARD_SHAPES = ["link", "story"] as const;
/** "link" is the preview inside a chat. "story" fills a phone screen for a status or story. */
export type CardShape = (typeof CARD_SHAPES)[number];

export const LINK_CARD_SIZE = { width: 1200, height: 630 };
const STORY_CARD_SIZE = { width: 1080, height: 1920 };

const FONT = `font-family="Baloo 2" font-weight="800"`;
const FONT_FILE = fileURLToPath(
  import.meta.resolve("@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf"),
);

const OUTCOME_COLORS: Record<StepOutcome, string> = { perfect: "#7be04a", partial: "#ffc21a", missed: "#ffffff40" };

export function drawShareCard(run: Run, shape: CardShape): Buffer {
  const svg = shape === "link" ? drawLinkCard(run) : drawStoryCard(run);
  const image = new Resvg(svg, { font: { fontFiles: [FONT_FILE], loadSystemFonts: false, defaultFontFamily: "Baloo 2" } });
  return image.render().asPng();
}

function drawLinkCard(run: Run): string {
  const { width, height } = LINK_CARD_SIZE;
  const { background, deep } = GAME_COLORS[run.gameId];
  const game = GAME_DETAILS[run.gameId];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="${background}"/>
    ${placeScene(run, 480, 0, 1050, 630)}
    <path d="M0 0h650l-90 630H0z" fill="${deep}"/>
    <text x="56" y="104" ${FONT} font-size="50" fill="#ffc21a">${game.name}</text>
    ${placeFace(run, 56, 136, 190)}
    <text x="272" y="222" ${FONT} font-size="${fitFontSize(run.player.name, 52, 300)}" fill="#fff">${escapeXml(run.player.name)}</text>
    <text x="272" y="278" ${FONT} font-size="36" fill="#ffffffb0">scored</text>
    <text x="50" y="466" ${FONT} font-size="150" fill="#fff">${run.totalPoints}</text>
    ${placeOutcomes(run, 56, 498, 54)}
    <g transform="translate(866 500) rotate(-4)"><rect width="300" height="92" rx="24" fill="#ffc21a"/>
      <text x="150" y="64" text-anchor="middle" ${FONT} font-size="46" fill="#2a1233">${BRAND_NAME}</text></g>
  </svg>`;
}

function drawStoryCard(run: Run): string {
  const { width, height } = STORY_CARD_SIZE;
  const { background, deep } = GAME_COLORS[run.gameId];
  const game = GAME_DETAILS[run.gameId];
  const stepsWidth = run.stepScores.length * 112 - 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="${deep}"/>
    ${placeScene(run, 0, 0, 1080, 780)}
    <path d="M0 700L1080 620v1300H0z" fill="${deep}"/>
    <circle cx="540" cy="760" r="196" fill="${background}"/>
    ${placeFace(run, 370, 590, 340)}
    <text x="540" y="1062" text-anchor="middle" ${FONT} font-size="${fitFontSize(run.player.name, 84, 900)}" fill="#fff">${escapeXml(run.player.name)}</text>
    <text x="540" y="1340" text-anchor="middle" ${FONT} font-size="290" fill="#ffc21a">${run.totalPoints}</text>
    ${placeOutcomes(run, (width - stepsWidth) / 2, 1400, 92)}
    <text x="540" y="1590" text-anchor="middle" ${FONT} font-size="64" fill="#fff">${game.name}</text>
    <g transform="translate(290 1660) rotate(-3)"><rect width="500" height="140" rx="38" fill="#ffc21a"/>
      <text x="250" y="98" text-anchor="middle" ${FONT} font-size="76" fill="#2a1233">${BRAND_NAME}</text></g>
  </svg>`;
}

const placeScene = (run: Run, x: number, y: number, width: number, height: number) =>
  `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">${GAME_SCENES[run.gameId]}</svg>`;

function placeFace(run: Run, x: number, y: number, size: number): string {
  const radius = size / 2;
  const clipId = `face-${size}`;
  return `<clipPath id="${clipId}"><circle cx="${x + radius}" cy="${y + radius}" r="${radius}"/></clipPath>
    <circle cx="${x + radius}" cy="${y + radius}" r="${radius + 9}" fill="#fff"/>
    <circle cx="${x + radius}" cy="${y + radius}" r="${radius}" fill="#ffe9b8"/>
    <g clip-path="url(#${clipId})"><svg x="${x}" y="${y}" width="${size}" height="${size * 1.1}" viewBox="0 0 120 132">${drawBust(PLAYER_LOOKS[run.player.face])}</svg></g>`;
}

const placeOutcomes = (run: Run, x: number, y: number, size: number) =>
  run.stepScores
    .map(({ outcome }, i) => {
      const gap = size * 0.217;
      return `<rect x="${x + i * (size + gap)}" y="${y}" width="${size}" height="${size}" rx="${size / 4}" fill="${OUTCOME_COLORS[outcome]}"/>`;
    })
    .join("");

/** Card images can't measure text, so long names shrink by an average letter width. */
function fitFontSize(text: string, largest: number, maxWidth: number): number {
  const AVERAGE_LETTER_WIDTH = 0.62;
  return Math.min(largest, maxWidth / (text.length * AVERAGE_LETTER_WIDTH));
}

export const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
