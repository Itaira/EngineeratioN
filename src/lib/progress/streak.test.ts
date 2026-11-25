import { describe, expect, it } from "vitest";
import { nextStreak } from "./streak";

describe("nextStreak", () => {
  it("does nothing on the same day", () => {
    const s = { current: 3, best: 5, lastActive: "2026-11-26", freezeWeek: null };
    expect(nextStreak(s, "2026-11-26")).toEqual(s);
  });

  it("starts at 1 with no history", () => {
    expect(nextStreak({ current: 0, best: 0, lastActive: null, freezeWeek: null }, "2026-11-26")).toEqual({
      current: 1,
      best: 1,
      lastActive: "2026-11-26",
      freezeWeek: null,
    });
  });

  it("adds one after yesterday", () => {
    const r = nextStreak({ current: 3, best: 3, lastActive: "2026-11-25", freezeWeek: null }, "2026-11-26");
    expect(r.current).toBe(4);
    expect(r.best).toBe(4);
  });

  it("forgives one missed day a week, once", () => {
    const frozen = nextStreak({ current: 3, best: 3, lastActive: "2026-11-24", freezeWeek: null }, "2026-11-26");
    expect(frozen).toMatchObject({ current: 4, freezeWeek: "2026-11-22" });
    expect(nextStreak({ ...frozen, lastActive: "2026-11-26" }, "2026-11-28").current).toBe(1);
  });

  it("resets after a longer gap but keeps best", () => {
    expect(
      nextStreak({ current: 9, best: 9, lastActive: "2026-11-20", freezeWeek: null }, "2026-11-26"),
    ).toMatchObject({ current: 1, best: 9 });
  });
});
