import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { KEYS } from "@/lib/store";
import {
  clearRequestedTopic,
  completeLesson,
  getProgress,
  markTopicServed,
  requestTopic,
  updateSettings,
} from "./service";
import { DEFAULT_SEMESTER_START } from "./types";
import { israelDate } from "@/lib/time";

const a = { date: "2026-11-26", section: "spark" as const, today: "2026-11-26" };

describe("progress service", () => {
  it("returns complete defaults when nothing is stored", async () => {
    const p = await getProgress(new MemoryStore());
    expect(p).toMatchObject({
      completed: {},
      topics: {},
      streak: { current: 0, best: 0, lastActive: null, freezeWeek: null },
      requestedTopicId: null,
      settings: { markers: {}, semesterStart: DEFAULT_SEMESTER_START },
    });
    expect(p.settings.currentCourseIds).toHaveLength(5);
  });

  it("fills missing fields of an older stored object", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.progress, { completed: { "x:spark": { at: "x" } } });
    const p = await getProgress(store);
    expect(Object.keys(p.completed)).toEqual(["x:spark"]);
    expect(p.streak.current).toBe(0);
    expect(p.settings.currentCourseIds).toHaveLength(5);
  });

  it("does not lose concurrent writes or double-count a streak", async () => {
    const store = new MemoryStore();
    await Promise.all([
      completeLesson(store, a),
      completeLesson(store, a),
      completeLesson(store, { ...a, section: "wider" }),
    ]);
    const p = await getProgress(store);
    expect(p.streak.current).toBe(1);
    expect(Object.keys(p.completed)).toHaveLength(2);
  });

  it("marks the topic served on that date done when spark completes", async () => {
    const store = new MemoryStore();
    await markTopicServed(store, "complex-functions/x", "2026-11-26");
    await markTopicServed(store, "complex-functions/y", "2026-11-25");
    await completeLesson(store, a);
    const p = await getProgress(store);
    expect(p.topics["complex-functions/x"].done).toBe(true);
    expect(p.topics["complex-functions/y"].done).toBe(false);
  });

  it("requestTopic rejects unknown ids and stores known ones", async () => {
    const store = new MemoryStore();
    await expect(requestTopic(store, "nope/none")).rejects.toThrow();
    const id = (await import("@/lib/curriculum")).COURSES[0].topics[0].id;
    await requestTopic(store, id);
    expect((await getProgress(store)).requestedTopicId).toBe(id);
  });

  it("clearRequestedTopic clears only the topic it names", async () => {
    const store = new MemoryStore();
    const [first, second] = (await import("@/lib/curriculum")).COURSES[0].topics;
    await requestTopic(store, second.id);
    await clearRequestedTopic(store, first.id);
    expect((await getProgress(store)).requestedTopicId).toBe(second.id);
    await clearRequestedTopic(store, second.id);
    expect((await getProgress(store)).requestedTopicId).toBeNull();
  });

  it("updateSettings ignores unknown courses, clamps markers and dates them", async () => {
    const store = new MemoryStore();
    const p = await updateSettings(
      store,
      {
        currentCourseIds: ["harmonic-analysis", "bogus"],
        markers: { "harmonic-analysis": 99, "complex-functions": 0, bogus: 3 },
      },
      "2026-11-20",
    );
    expect(p.settings.currentCourseIds).toEqual(["harmonic-analysis"]);
    expect(p.settings.markers).toEqual({
      "harmonic-analysis": { unit: 3, setOn: "2026-11-20" },
      "complex-functions": { unit: 1, setOn: "2026-11-20" },
    });
  });

  it("updateSettings ignores a NaN or infinite marker and keeps the one already set", async () => {
    const store = new MemoryStore();
    await updateSettings(store, { markers: { "harmonic-analysis": 2 } }, "2026-11-20");
    const p = await updateSettings(store, {
      markers: { "harmonic-analysis": Number.NaN, "complex-functions": Number.POSITIVE_INFINITY, "probability-statistics": -Infinity },
    });
    expect(p.settings.markers).toEqual({ "harmonic-analysis": { unit: 2, setOn: "2026-11-20" } });
  });

  it("updateSettings removes a marker given null, so the estimate applies again", async () => {
    const store = new MemoryStore();
    await updateSettings(store, { markers: { "harmonic-analysis": 2, "complex-functions": 4 } }, "2026-11-20");
    const p = await updateSettings(store, { markers: { "harmonic-analysis": null } }, "2026-11-21");
    expect(p.settings.markers).toEqual({ "complex-functions": { unit: 4, setOn: "2026-11-20" } });
  });

  it("reads an old bare-number marker as set today, and the next write stores that form", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.progress, { settings: { markers: { "harmonic-analysis": 2, bogus: { nope: 1 } } } });
    const today = israelDate();
    expect((await getProgress(store)).settings.markers).toEqual({ "harmonic-analysis": { unit: 2, setOn: today } });
    await completeLesson(store, { date: today, section: "wider", today });
    const stored = await store.get<{ settings: { markers: unknown } }>(KEYS.progress);
    expect(stored?.settings.markers).toEqual({ "harmonic-analysis": { unit: 2, setOn: today } });
  });
});
