/** SVG drawings as text, so the same face appears in the app and on share card images. */

type HairStyle = "short" | "curly" | "long" | "bun" | "turban";

export type Look = {
  skin: string;
  hair: HairStyle;
  clothes: string;
  hairColor?: string;
  dupatta?: string;
  hasBeard?: boolean;
  hasMoustache?: boolean;
  hasGlasses?: boolean;
  hasBindi?: boolean;
  hasEarrings?: boolean;
};

const HAIR: Record<HairStyle, (color: string) => [back: string, front: string]> = {
  short: (c) => [
    ``,
    `<path d="M27 52C24 22 44 12 62 14c22 0 34 14 31 38-5-8-8-14-12-17-14 5-34 5-42 0-5 4-8 9-12 17z" fill="${c}"/>`,
  ],
  curly: (c) => [
    ``,
    `<g fill="${c}"><circle cx="34" cy="38" r="13"/><circle cx="44" cy="24" r="13"/><circle cx="60" cy="19" r="14"/><circle cx="76" cy="24" r="13"/><circle cx="87" cy="38" r="13"/></g>`,
  ],
  long: (c) => [
    `<path d="M24 56C20 20 42 10 60 10s42 10 37 46l4 46H20z" fill="${c}"/>`,
    `<path d="M28 54c0-20 12-30 33-30s31 12 31 30c-12-4-24-12-30-22-8 12-20 18-34 22z" fill="${c}"/>`,
  ],
  bun: (c) => [
    `<circle cx="60" cy="11" r="13" fill="${c}"/><path d="M26 60c-4-30 14-44 34-44s38 14 34 44z" fill="${c}"/>`,
    `<path d="M28 50c2-18 14-28 32-28s30 10 32 28c-12-4-24-10-32-22-8 12-20 18-32 22z" fill="${c}"/>`,
  ],
  turban: (c) => [
    ``,
    `<path d="M22 46C18 18 40 6 60 6s42 12 38 40C84 34 72 30 60 30s-24 4-38 16z" fill="${c}"/><path d="M24 42C40 14 66 10 88 18M22 34c14-16 28-24 46-27M60 30c14-8 26-8 36-2" fill="none" stroke="#0003" stroke-width="3.5"/>`,
  ],
};

export type Mood = "happy" | "upset";

const BROWS: Record<Mood, string> = {
  happy: "M40 47q7-5 13-1M67 46q7-4 13 1",
  upset: "M39 43l14 6M81 43l-14 6",
};
const MOUTHS: Record<Mood, string> = {
  happy: `<path d="M48 75q12 3 24 0-2 13-12 13T48 75z" fill="#7a1226"/><path d="M50 76q10 2.6 20 0v3q-10 2-20 0z" fill="#fff"/>`,
  upset: `<path d="M49 84q11-11 22 0" fill="none" stroke="#7a1226" stroke-width="4.5" stroke-linecap="round"/>`,
};

/** Head and shoulders in a 120 by 132 box. Parts have class names so the app can animate them. */
export function drawBust(look: Look, mood: Mood = "happy"): string {
  const hairColor = look.hairColor ?? "#24131c";
  const [back, front] = HAIR[look.hair](hairColor);
  return `${back}
 <path d="M8 132c2-26 22-34 52-34s50 8 52 34z" fill="${look.clothes}"/><path d="M60 98c30 0 50 8 52 34H78c2-16-6-26-18-34z" fill="#0002"/>
 <path d="M48 84h24v16c-4 9-20 9-24 0z" fill="${look.skin}"/><path d="M48 88h24v7c-8 6-18 5-24-1z" fill="#0002"/>
 <circle cx="27" cy="60" r="7" fill="${look.skin}"/><circle cx="93" cy="60" r="7" fill="${look.skin}"/>
 <path d="M28 54c0-22 14-32 32-32s32 10 32 32c0 24-14 40-32 40S28 78 28 54z" fill="${look.skin}"/>
 <path d="M72 25c13 4 20 14 20 29 0 24-14 40-32 40 16-8 22-24 22-42 0-11-4-20-10-27z" fill="#0000001c"/>
 ${front}
 <g class="eyes" fill="#1d1020"><ellipse cx="47" cy="57" rx="4.6" ry="5.6"/><ellipse cx="73" cy="57" rx="4.6" ry="5.6"/></g><circle cx="49" cy="55" r="1.7" fill="#fff"/><circle cx="75" cy="55" r="1.7" fill="#fff"/>
 <path d="${BROWS[mood]}" stroke="#24131c" stroke-width="3.2" fill="none" stroke-linecap="round"/>
 <path d="M60 58q5 8-1 10" stroke="#0004" stroke-width="2.6" fill="none" stroke-linecap="round"/>
 ${look.hasBeard ? `<path d="M30 62c4 8 8 9 14 9 10-6 22-6 32 0 6 0 10-1 14-9 0 24-13 37-30 37S30 86 30 62z" fill="${hairColor}"/>` : ""}
 <g class="mouth">${MOUTHS[mood]}</g>
 ${look.hasMoustache ? `<path d="M60 70c-6-5-16-2-21 4 8 2 16 2 21-1 5 3 13 3 21 1-5-6-15-9-21-4z" fill="#24131c"/>` : ""}
 ${look.hasGlasses ? `<g fill="#ffffff30" stroke="#1d1020" stroke-width="3.2"><circle cx="46" cy="57" r="11"/><circle cx="74" cy="57" r="11"/><path d="M57 56q3-2 6 0" fill="none"/></g>` : ""}
 ${look.hasBindi ? `<circle cx="60" cy="42" r="3.4" fill="#d11138"/>` : ""}
 ${look.hasEarrings ? `<circle cx="26" cy="70" r="4" fill="#ffc21a"/><circle cx="94" cy="70" r="4" fill="#ffc21a"/>` : ""}
 ${look.dupatta ? `<path d="M14 132C18 96 16 14 60 4c44 10 42 92 46 128H92C92 84 96 26 60 20 24 26 28 84 28 132z" fill="${look.dupatta}"/><path d="M100 100c2 12 4 22 6 32H92c1-10 1-22 1-32z" fill="#0002"/>` : ""}`;
}

/** A bust with a thick paper edge, like a figure cut out for a collage. */
export function placeCutout(look: Look, x: number, y: number, scale: number, mood: Mood = "happy"): string {
  const drawing = drawBust(look, mood);
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g stroke="#fff" stroke-width="9" stroke-linejoin="round">${drawing}</g>${drawing}</g>`;
}
