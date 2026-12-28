import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as fontkit from "fontkit";

/** The card renderer misplaces Hindi vowel signs, so text is turned into outlines here, with proper shaping. */

const loadFont = (file: string) => {
  const font = fontkit.create(readFileSync(join(process.cwd(), "node_modules", file)));
  if (!("layout" in font)) throw new Error(`${file} is a collection, not one font`);
  return font;
};

const FONTS = {
  painted: loadFont("@expo-google-fonts/modak/400Regular/Modak_400Regular.ttf"),
  /** For names, which can be in more scripts than the painted font covers. */
  name: loadFont("@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf"),
};

export type Outline = { path: string; width: number };

/** One path for the whole text, with its baseline's middle at 0, 0. Text wider than maxWidth is scaled down. */
export function outlineText(text: string, font: keyof typeof FONTS, size: number, maxWidth = Infinity): Outline {
  const { glyphs, positions, advanceWidth } = FONTS[font].layout(text);
  const { unitsPerEm } = FONTS[font];
  const scale = Math.min(size, (maxWidth * unitsPerEm) / advanceWidth) / unitsPerEm;
  let penX = -advanceWidth / 2;
  const path = glyphs
    .map((glyph, i) => {
      const { xOffset, yOffset, xAdvance } = positions[i]!;
      const placed = glyph.path
        .translate(penX + xOffset, yOffset)
        .scale(scale, -scale)
        .toSVG();
      penX += xAdvance;
      return placed;
    })
    .join("");
  return { path, width: advanceWidth * scale };
}
