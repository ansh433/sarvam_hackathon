import { describe, expect, it } from "vitest";
import { rukoMat } from "../src/games/ruko-mat/ruko-mat.game.ts";
import { followTalk } from "../src/games/ruko-mat/talk.ts";

const VOICE_DB = -22;
const ROOM_DB = -65;
const levels = (...parts: [db: number, seconds: number][]) =>
  parts.flatMap(([db, seconds]) => Array<number>(seconds * 20).fill(db));

/** Real voices dip between syllables, which is how the room's own noise is found. */
const talking = (seconds: number, room = ROOM_DB) =>
  Array.from({ length: seconds * 20 }, (_, i) => (i % 8 === 7 ? room : VOICE_DB));

describe("following a talk", () => {
  it("ends two seconds after the last word and doesn't count the silence", () => {
    const talk = followTalk([...levels([ROOM_DB, 1]), ...talking(10), ...levels([ROOM_DB, 5]), ...talking(10)]);
    expect(talk).toMatchObject({ hasStarted: true, isOver: true, didFinish: false });
    expect(talk.spokeMs).toBeGreaterThanOrEqual(9_900);
    expect(talk.spokeMs).toBeLessThanOrEqual(10_000);
  });

  it("survives a pause just under two seconds and remembers it", () => {
    const talk = followTalk([...talking(5), ...levels([ROOM_DB, 1.8]), ...talking(5)]);
    expect(talk.isOver).toBe(false);
    expect(talk.longestPauseMs).toBeGreaterThanOrEqual(1_800);
    expect(talk.longestPauseMs).toBeLessThan(2_000);
  });

  it("gives five seconds to begin, and a cough isn't a beginning", () => {
    const talk = followTalk(levels([ROOM_DB, 1], [VOICE_DB, 0.15], [ROOM_DB, 4]));
    expect(talk).toMatchObject({ hasStarted: false, isOver: true, spokeMs: 0 });
  });

  it("finishes at the minute", () => {
    expect(followTalk(talking(70))).toMatchObject({ isOver: true, didFinish: true, spokeMs: 60_000 });
  });

  it("still notices silence in a noisy room", () => {
    const FAN_DB = -44;
    const talk = followTalk([...levels([FAN_DB, 1]), ...talking(8, FAN_DB), ...levels([FAN_DB, 3])]);
    expect(talk).toMatchObject({ isOver: true, didFinish: false });
  });

  it("never changes its mind about a run that's over", () => {
    const run = [...talking(4), ...levels([ROOM_DB, 2])];
    expect(followTalk([...run, ...talking(20)])).toEqual(followTalk(run));
  });
});

describe("scoring Ruko Mat!", () => {
  const topic = {
    topic: "t",
    topicHindi: "t",
    surpriseWords: [
      { word: "cooker", alsoWritten: ["कुकर"] },
      { word: "Wi-Fi", alsoWritten: ["वाईफाई"] },
      { word: "mango", alsoWritten: [] },
    ],
  };
  const run = (transcript: string | null, seconds = 10) => [
    {
      move: rukoMat.readSpeech!(topic, { levels: talking(seconds), transcript, isDailyLimitReached: false }),
      elapsedMs: 0,
    },
  ];

  it("finds the words in either script, and not inside other words", () => {
    expect(run("मेरा कुकर and two WI-FI routers, mangoes")[0]!.move.wordsUsed).toEqual(["cooker", "Wi-Fi", "mango"]);
    expect(run("pressurecooker flamango")[0]!.move.wordsUsed).toEqual([]);
  });

  it("pays for seconds and words", () => {
    const [withWord, without] = rukoMat.scoreStep(topic, [run("a mango"), run("nothing")]);
    expect(withWord!.points - without!.points).toBe(100);
    expect(without!.points).toBeGreaterThanOrEqual(99);
  });

  it("ignores words for everyone when one player's couldn't be checked", () => {
    const [first, second] = rukoMat.scoreStep(topic, [run("a mango"), run(null)]);
    expect(first!.points).toBe(second!.points);
  });

  it("scores a player who never spoke as zero", () => {
    expect(rukoMat.scoreStep(topic, [[], run("", 0)]).map(({ points }) => points)).toEqual([0, 0]);
  });
});
