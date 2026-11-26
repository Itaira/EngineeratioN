// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSession = vi.fn();
const revalidatePath = vi.fn();
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));
let store: import("@/lib/store").Store;
vi.mock("@/lib/store", async (orig) => ({
  ...(await orig<typeof import("@/lib/store")>()),
  getStore: () => store,
}));

const { completeLessonAction, flagCardAction } = await import("./lessons");
const { KEYS } = await import("@/lib/store");
const { MemoryStore } = await import("@/lib/store/memory-store");
const { getProgress } = await import("@/lib/progress/service");
const { israelDate } = await import("@/lib/time");

beforeEach(() => {
  store = new MemoryStore();
  requireSession.mockReset().mockResolvedValue(undefined);
  revalidatePath.mockReset();
});

describe("completeLessonAction", () => {
  it("checks the session before writing anything", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(completeLessonAction("2026-11-26", "spark")).rejects.toThrow("unauthorized");
    expect(await store.get(KEYS.progress)).toBeNull();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("completes the lesson, returns the new streak and revalidates Today", async () => {
    expect(await completeLessonAction("2026-11-26", "spark")).toEqual({ streak: 1 });
    const progress = await getProgress(store);
    expect(progress.completed["2026-11-26:spark"]).toEqual({ at: israelDate() });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it.each(["spark", "wider", "signal", "founder"] as const)("accepts and records the %s section", async (section) => {
    await completeLessonAction("2026-11-26", section);
    expect((await getProgress(store)).completed[`2026-11-26:${section}`]).toEqual({ at: israelDate() });
  });

  it("is idempotent", async () => {
    await completeLessonAction("2026-11-26", "spark");
    expect(await completeLessonAction("2026-11-26", "spark")).toEqual({ streak: 1 });
    const progress = await getProgress(store);
    expect(Object.keys(progress.completed)).toEqual(["2026-11-26:spark"]);
    expect(progress.streak.current).toBe(1);
  });

  it("rejects a bad date or section and writes nothing", async () => {
    await expect(completeLessonAction("2026-13-01", "spark")).rejects.toThrow(/invalid/i);
    await expect(completeLessonAction("2026-11-26", "quests" as never)).rejects.toThrow(/invalid/i);
    expect(await store.get(KEYS.progress)).toBeNull();
  });
});

describe("flagCardAction", () => {
  it("checks the session before writing anything", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(flagCardAction("2026-11-26", "spark", 2)).rejects.toThrow("unauthorized");
    expect(await store.get(KEYS.flags)).toBeNull();
  });

  it("appends the flag with a timestamp and ignores a duplicate of the same card", async () => {
    await flagCardAction("2026-11-26", "spark", 2);
    await flagCardAction("2026-11-26", "spark", 2);
    await flagCardAction("2026-11-26", "wider", 2);
    const flags = await store.get<{ date: string; section: string; cardIndex: number; at: string }[]>(KEYS.flags);
    expect(flags).toHaveLength(2);
    expect(flags![0]).toEqual({ date: "2026-11-26", section: "spark", cardIndex: 2, at: expect.any(String) });
    expect(Number.isNaN(Date.parse(flags![0].at))).toBe(false);
    expect(flags![1]).toMatchObject({ section: "wider", cardIndex: 2 });
  });

  it("keeps every flag when several land at once", async () => {
    await Promise.all([0, 1, 2, 3, 4].map((i) => flagCardAction("2026-11-26", "spark", i)));
    expect(await store.get(KEYS.flags)).toHaveLength(5);
  });

  it.each([
    ["not a date", "x", "spark", 1],
    ["an impossible date", "2026-02-30", "spark", 1],
    ["an unknown section", "2026-11-26", "quests", 1],
    ["a negative index", "2026-11-26", "spark", -1],
    ["a fractional index", "2026-11-26", "spark", 1.5],
    ["a non-number index", "2026-11-26", "spark", "1"],
  ])("rejects %s and writes nothing", async (_, date, section, index) => {
    await expect(flagCardAction(date as string, section as never, index as never)).rejects.toThrow(/invalid/i);
    expect(await store.get(KEYS.flags)).toBeNull();
  });
});
