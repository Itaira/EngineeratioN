// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
const requireSession = vi.fn();
const revalidatePath = vi.fn();
const buildDrop = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));
vi.mock("@/lib/drop/build", () => ({ buildDrop: (...a: unknown[]) => buildDrop(...a) }));

const { saveCoursesAction, saveMarkersAction, saveSemesterStartAction, rebuildTodayAction, rewriteTodayAction } = await import("./settings");
const { getProgress } = await import("@/lib/progress/service");
const { KEYS } = await import("@/lib/store");
const { israelDate } = await import("@/lib/time");

beforeEach(() => {
  store = new MemoryStore();
  requireSession.mockReset().mockResolvedValue(undefined);
  revalidatePath.mockReset();
  buildDrop.mockReset();
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
});
afterEach(() => vi.unstubAllEnvs());

describe("settings actions", () => {
  it("check the session first", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(saveCoursesAction(["calculus-1"])).rejects.toThrow("unauthorized");
    await expect(saveMarkersAction({ "harmonic-analysis": 2 })).rejects.toThrow("unauthorized");
    await expect(saveSemesterStartAction("2026-10-20")).rejects.toThrow("unauthorized");
    await expect(rebuildTodayAction()).rejects.toThrow("unauthorized");
    await expect(rewriteTodayAction()).rejects.toThrow("unauthorized");
    expect(buildDrop).not.toHaveBeenCalled();
    expect((await getProgress(store)).settings.semesterStart).toBe("2026-10-25");
  });

  it("saves the current courses, without duplicates, and revalidates", async () => {
    await saveCoursesAction(["harmonic-analysis", "physics-lab", "physics-lab"]);
    expect((await getProgress(store)).settings.currentCourseIds).toEqual(["harmonic-analysis", "physics-lab"]);
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it.each([
    ["an unknown course", ["nope"]],
    ["a track course", ["communications"]],
    ["an industry extra", ["version-control"]],
    ["a non-array", "harmonic-analysis"],
    ["a non-string id", [3]],
  ])("rejects %s as a current course", async (_, ids) => {
    await expect(saveCoursesAction(ids as never)).rejects.toThrow();
    expect((await getProgress(store)).settings.currentCourseIds).toHaveLength(5);
  });

  it("saves markers for current courses, dated today", async () => {
    await saveMarkersAction({ "harmonic-analysis": 3, "complex-functions": 9 });
    const setOn = israelDate();
    expect((await getProgress(store)).settings.markers).toEqual({
      "harmonic-analysis": { unit: 3, setOn },
      "complex-functions": { unit: 9, setOn },
    });
  });

  it("removes a marker given null, so the estimate applies again", async () => {
    await saveMarkersAction({ "harmonic-analysis": 3, "complex-functions": 9 });
    await saveMarkersAction({ "harmonic-analysis": null });
    expect(Object.keys((await getProgress(store)).settings.markers)).toEqual(["complex-functions"]);
  });

  it.each([
    ["a course he is not taking", { "calculus-1": 2 }],
    ["a unit past the course's last", { "harmonic-analysis": 3, "complex-functions": 10 }],
    ["a unit below 1", { "harmonic-analysis": 0 }],
    ["a fractional unit", { "harmonic-analysis": 1.5 }],
    ["NaN", { "harmonic-analysis": Number.NaN }],
    ["a string unit", { "harmonic-analysis": "2" }],
    ["an object unit", { "harmonic-analysis": { unit: 2, setOn: "2026-11-26" } }],
    ["null for a course he is not taking", { "calculus-1": null }],
    ["a non-object", null],
  ])("rejects a marker for %s", async (_, markers) => {
    await expect(saveMarkersAction(markers as never)).rejects.toThrow();
    expect((await getProgress(store)).settings.markers).toEqual({});
  });

  it("saves a real semester start date and rejects anything else", async () => {
    await saveSemesterStartAction("2026-10-20");
    expect((await getProgress(store)).settings.semesterStart).toBe("2026-10-20");
    await expect(saveSemesterStartAction("2026-02-30")).rejects.toThrow();
    await expect(saveSemesterStartAction("")).rejects.toThrow();
    expect((await getProgress(store)).settings.semesterStart).toBe("2026-10-20");
  });
});

describe("rebuildTodayAction", () => {
  it("runs the locked build and returns each section's status afterwards", async () => {
    const repaired = { ...sampleDrop, date: israelDate(), signal: { status: "failed" as const, error: "feeds down" } };
    buildDrop.mockImplementation(async () => {
      await store.set(KEYS.drop(israelDate()), repaired);
      return repaired;
    });
    expect(await rebuildTodayAction()).toEqual({
      message: null,
      sections: { spark: "ok", wider: "ok", signal: "failed", founder: "ok" },
    });
    expect(buildDrop).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("passes on the message without a key, with no build", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await rebuildTodayAction()).toEqual({ message: "עדיין לא הוגדר מפתח API", sections: null });
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("passes on a build failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    buildDrop.mockRejectedValue(new Error("disk full"));
    expect(await rebuildTodayAction()).toEqual({ message: "החבילה לא נבנתה הפעם. נסו שוב בעוד כמה דקות.", sections: null });
  });
});

describe("rewriteTodayAction", () => {
  it("rebuilds every section (force) under the lock and returns each section's status", async () => {
    const rebuilt = { ...sampleDrop, date: israelDate() };
    buildDrop.mockImplementation(async () => {
      await store.set(KEYS.drop(israelDate()), rebuilt);
      return rebuilt;
    });
    expect(await rewriteTodayAction()).toEqual({ message: null, sections: { spark: "ok", wider: "ok", signal: "ok", founder: "ok" } });
    expect(buildDrop).toHaveBeenCalledTimes(1);
    expect(buildDrop.mock.calls[0][0]).toMatchObject({ force: true });
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("passes on the no-key message without building", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await rewriteTodayAction()).toEqual({ message: "עדיין לא הוגדר מפתח API", sections: null });
    expect(buildDrop).not.toHaveBeenCalled();
  });
});
