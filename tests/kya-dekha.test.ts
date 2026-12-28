import { describe, expect, it } from "vitest";
import { findSaidDetails, listDetails } from "../src/games/kya-dekha/details.ts";
import { kyaDekha } from "../src/games/kya-dekha/kya-dekha.game.ts";
import type { Picture } from "../src/games/kya-dekha/kya-dekha.types.ts";

const picture: Picture = {
  place: "beach",
  things: [
    { thing: "kite", spot: "sky-left", count: 2, color: "red" },
    { thing: "sun", spot: "sky-right", count: 1, color: null },
    { thing: "dog", spot: "left", count: 3, color: null },
    { thing: "auto", spot: "middle", count: 1, color: "green" },
    { thing: "umbrella", spot: "right", count: 1, color: "yellow" },
  ],
};
const EVERYTHING = listDetails(picture)
  .map(({ id }) => id)
  .sort();
const said = (transcript: string) => findSaidDetails(picture, transcript).sort();

describe("hearing details in a description", () => {
  it("finds every detail in English", () => {
    expect(
      said(
        "It's a beach. There are two red kites and the sun in the sky. On the left there are three dogs, " +
          "in the middle there's a green auto, and on the right a yellow umbrella.",
      ),
    ).toEqual(EVERYTHING);
  });
  it("finds every detail in Hindi", () => {
    expect(
      said(
        "यह समुद्र का किनारा है। आसमान में दो लाल पतंगें और सूरज है। बाईं तरफ़ तीन कुत्ते हैं, बीच में एक हरा ऑटो है और दाईं तरफ़ पीला छाता है।",
      ),
    ).toEqual(EVERYTHING);
  });
  it("finds every detail in Hinglish", () => {
    expect(
      said(
        "Ye beach hai. Upar do laal patang aur suraj hai. Left mein teen kutte hain, beech mein ek hara auto hai aur right mein peela chhata hai.",
      ),
    ).toEqual(EVERYTHING);
  });
  it("gives each colour to the thing it was said about", () => {
    expect(said("a green kite and a red auto")).toEqual(["thing:auto:seen", "thing:kite:seen"]);
    expect(said("the auto is green and the kite is red")).toEqual(
      ["color:auto:green", "color:kite:red", "thing:auto:seen", "thing:kite:seen"].sort(),
    );
  });
  it("puts a position with the thing before it when both are as close", () => {
    expect(said("a dog on the left, an umbrella on the right")).toEqual(
      ["position:dog:left", "position:umbrella:right", "thing:dog:seen", "thing:umbrella:seen"].sort(),
    );
  });
  it("takes the last word when someone corrects themselves, so listing every colour doesn't work", () => {
    expect(said("a blue auto, no, a green auto")).toContain("color:auto:green");
    expect(said("green auto red auto blue auto pink auto")).not.toContain("color:auto:green");
  });
  it("keeps a position said before its thing apart from the last thing", () => {
    expect(said("beech mein hara auto, left mein teen kutte, right mein peele chhate")).toEqual(
      expect.arrayContaining(["position:auto:middle", "position:dog:left", "position:umbrella:right"]),
    );
  });
  it("never confuses the Hindi number do with dog", () => {
    expect(said("dog")).toEqual(["thing:dog:seen"]);
  });
});

describe("scoring Kya Dekha?", () => {
  const change = (index: number, changes: object): Picture => ({
    ...picture,
    things: picture.things.map((placed, i) => (i === index ? { ...placed, ...changes } : placed)),
  });
  const step = {
    picture,
    lookalikes: [change(0, { color: "blue" }), change(2, { count: 2 }), change(3, { color: "red" })],
  };
  const describeAs = (transcript: string | null) => [
    { move: kyaDekha.readSpeech!(step, { levels: [], transcript, isDailyLimitReached: false }), elapsedMs: 0 },
  ];
  const score = (...transcripts: (string | null)[]) => kyaDekha.scoreStep(step, transcripts.map(describeAs));

  it("pays for details, and for each lookalike a listener could cross off", () => {
    const share = Math.round((2 / EVERYTHING.length) * 800);
    expect(score("a kite and a dog")[0]).toMatchObject({ points: share, outcome: "partial" });
    expect(score("three dogs, a green auto, red kites")[0]).toMatchObject({ outcome: "perfect" });
    expect(score("nothing much")[0]).toMatchObject({ points: 0, outcome: "missed" });
  });
  it("scores nobody when one player couldn't be heard", () => {
    expect(score("three dogs", null).map(({ points }) => points)).toEqual([0, 0]);
  });
});
