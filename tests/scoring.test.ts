import { describe, expect, it } from "vitest";
import { dhabaRush } from "../src/games/dhaba-rush/dhaba-rush.game.ts";
import type { DhabaOrder, Plate } from "../src/games/dhaba-rush/dhaba-rush.types.ts";
import { gharKahan } from "../src/games/ghar-kahan/ghar-kahan.game.ts";
import type { StateCode } from "../src/games/ghar-kahan/state-map.ts";
import { meleMein } from "../src/games/mele-mein/mele-mein.game.ts";
import type { FairSearch } from "../src/games/mele-mein/mele-mein.types.ts";
import { scamYaSach } from "../src/games/scam-ya-sach/scam-ya-sach.game.ts";
import type { PhoneCall, ScamMove } from "../src/games/scam-ya-sach/scam-ya-sach.types.ts";
import { calculateRatingChange } from "../src/modules/runs/ratings.ts";
import { countDayStreak } from "../src/modules/runs/runs.service.ts";
import { getIndiaDay } from "../src/shared/india-day.ts";

const order: DhabaOrder = {
  clip: "/clips/a.mp3",
  language: "hi-IN",
  customer: "g1",
  plate: { chai: 2, samosa: 3 },
  spokenText: "दो चाय, तीन समोसे",
  englishText: "Two chai, three samosas",
  numberHints: [],
};
const serve = (plate: Plate, elapsedMs = 10_000) => dhabaRush.scoreStep(order, [[{ move: { plate }, elapsedMs }]])[0]!;

describe("Dhaba Rush", () => {
  it("pays for each right food and for speed on a perfect plate", () => {
    expect(serve({ chai: 2, samosa: 3 })).toMatchObject({ points: 300, outcome: "perfect" });
  });
  it("gives no speed bonus when anything is wrong", () => {
    expect(serve({ chai: 2, samosa: 1 }, 0)).toMatchObject({ points: 100, outcome: "partial" });
    expect(serve({ chai: 2, samosa: 3, dosa: 1 }, 0)).toMatchObject({ points: 150, outcome: "partial" });
  });
  it("never goes below zero, and treats a zero count as not served", () => {
    expect(serve({ dosa: 5 })).toMatchObject({ points: 0, outcome: "missed" });
    expect(serve({ chai: 2, samosa: 3, dosa: 0 }).outcome).toBe("perfect");
  });
  it("scores nothing for a player who never served", () => {
    expect(dhabaRush.scoreStep(order, [[]])[0]).toMatchObject({ points: 0, outcome: "missed" });
  });
  it("never shows the answer while playing", () => {
    const view = JSON.stringify(dhabaRush.viewStep(order));
    expect(view).not.toContain("plate");
    expect(view).not.toContain("samosa");
  });
});

describe("Ghar Kahan?", () => {
  const call = {
    clip: "/clips/b.mp3",
    language: "te-IN" as const,
    homeStates: ["TS", "AP"] as StateCode[],
    englishText: "Come home",
  };
  const pin = (stateCode: StateCode) => gharKahan.scoreStep(call, [[{ move: { stateCode }, elapsedMs: 7_500 }]])[0]!;

  it("accepts any home state", () => {
    expect(pin("TS")).toMatchObject({ points: 1100, outcome: "perfect" });
    expect(pin("AP")).toMatchObject({ points: 1100, outcome: "perfect" });
  });
  it("pays less the further away the pin lands", () => {
    expect(pin("KA")).toMatchObject({ points: 750, outcome: "partial" });
    expect(pin("LA")).toMatchObject({ points: 0, outcome: "missed" });
  });
  it("sends phones nothing but the voice", () => {
    expect(gharKahan.viewStep(call)).toBeNull();
  });
});

describe("Scam Ya Sach?", () => {
  const scam: PhoneCall = {
    clip: "/clips/c.mp3",
    clipMs: 13_000,
    language: "hi-IN",
    callerName: "Suraj Bank",
    callerFace: "zoya",
    trick: { startsAtMs: 6_000, endsAtMs: 10_000 },
    trickName: "The OTP trick",
    lesson: "Never read out an OTP.",
  };
  const end = (call: PhoneCall, action: ScamMove["action"], elapsedMs: number) =>
    scamYaSach.scoreStep(call, [[{ move: { action }, elapsedMs }]])[0]!;

  it("pays most for hanging up while the trick is being said", () => {
    expect(end(scam, "hung_up", 6_000)).toMatchObject({ points: 1200, outcome: "perfect" });
    expect(end(scam, "hung_up", 12_700)).toMatchObject({ points: 700, outcome: "partial" });
    expect(end(scam, "heard_to_end", 13_000)).toMatchObject({ points: 0, outcome: "missed" });
  });
  it("never lets hanging up on everyone beat listening", () => {
    expect(end(scam, "hung_up", 1_000)).toMatchObject({ points: 400, outcome: "partial" });
    expect(end({ ...scam, trick: null }, "hung_up", 1_000)).toMatchObject({ points: 0, outcome: "missed" });
    expect(end({ ...scam, trick: null }, "heard_to_end", 13_000)).toMatchObject({ points: 1000, outcome: "perfect" });
  });
  it("doesn't believe a phone that claims the call ended early", () => {
    expect(end({ ...scam, trick: null }, "heard_to_end", 2_000).points).toBe(0);
  });
  it("keeps the trick secret while the call runs", () => {
    expect(JSON.stringify(scamYaSach.viewStep(scam))).not.toMatch(/trick|lesson|OTP/);
  });
});

describe("Mele Mein", () => {
  const search: FairSearch = {
    lostClip: "/clips/d.mp3",
    lostPersonIndex: 1,
    crowd: [
      { clip: "/clips/e.mp3", language: "ta-IN", spot: { x: 20, y: 30 } },
      { clip: "/clips/f.mp3", language: "bn-IN", spot: { x: 80, y: 60 } },
    ],
  };
  const pick = (personIndex: number, elapsedMs: number) =>
    meleMein.scoreStep(search, [[{ move: { personIndex }, elapsedMs }]])[0]!;

  it("pays for the right person, and more for finding them sooner", () => {
    expect(pick(1, 0)).toMatchObject({ points: 1200, outcome: "perfect" });
    expect(pick(1, 45_000).points).toBe(500);
    expect(pick(0, 0)).toMatchObject({ points: 0, outcome: "missed" });
  });
  it("shows phones the crowd but not who is lost or what they speak", () => {
    expect(JSON.stringify(meleMein.viewStep(search))).not.toMatch(/lost|-IN/);
  });
});

describe("Ratings and streaks", () => {
  it("moves more when the weaker player wins", () => {
    expect(calculateRatingChange(1000, 1000, "win")).toBe(16);
    expect(calculateRatingChange(1000, 1400, "win")).toBeGreaterThan(calculateRatingChange(1400, 1000, "win"));
  });
  it("starts a new day at midnight in India", () => {
    expect(getIndiaDay(Date.parse("2026-12-27T18:29:59Z"))).toBe("2026-12-27");
    expect(getIndiaDay(Date.parse("2026-12-27T18:30:00Z"))).toBe("2026-12-28");
  });
  it("keeps a streak alive until today is over", () => {
    expect(countDayStreak(["2026-12-27", "2026-12-26"], "2026-12-28")).toBe(2);
    expect(countDayStreak(["2026-12-28", "2026-12-27", "2026-12-25"], "2026-12-28")).toBe(2);
    expect(countDayStreak(["2026-12-25"], "2026-12-28")).toBe(0);
  });
});
