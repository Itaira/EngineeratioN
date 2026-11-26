import { beforeEach, describe, expect, it } from "vitest";
import { SEED_QUESTS } from "@/data/quests";
import type { Quest } from "@/lib/content/schema";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { addAiQuest, hasQuestForWeek, listQuests, resumeBullets, setQuestStatus, type QuestState } from "./service";

const aiQuest: Quest = {
  id: "ai/build-an-rc-filter",
  title: "Build an RC filter",
  why: "You studied it this week.",
  steps: ["Pick R and C", "Measure the cutoff"],
  resumeBullet: "Built and measured a first-order RC low-pass filter",
  category: "project",
  source: "ai",
};
const older: Quest = { ...aiQuest, id: "ai/older", title: "Older" };

let store = new MemoryStore();
beforeEach(() => {
  store = new MemoryStore();
});

describe("quests service", () => {
  it("lists every seed quest as to do on a fresh store", async () => {
    const list = await listQuests(store);
    expect(list.map((q) => q.id)).toEqual(SEED_QUESTS.map((q) => q.id));
    expect(list.every((q) => q.status === "todo")).toBe(true);
  });

  it("lists AI quests first, newest first, then seed quests in file order", async () => {
    await addAiQuest(store, older, "2026-11-15");
    await addAiQuest(store, aiQuest, "2026-11-22");
    const list = await listQuests(store);
    expect(list[0].id).toBe(aiQuest.id);
    expect(list.slice(0, 2).map((q) => q.id)).toEqual([aiQuest.id, older.id]);
    expect(list.slice(2).map((q) => q.id)).toEqual(SEED_QUESTS.map((q) => q.id));
  });

  it("sets a status and lists it", async () => {
    await setQuestStatus(store, "seed/git-basics", "doing");
    expect((await listQuests(store)).find((q) => q.id === "seed/git-basics")?.status).toBe("doing");
  });

  it("collects the resume bullet of every done quest", async () => {
    await setQuestStatus(store, "seed/git-basics", "done");
    expect(await resumeBullets(store)).toEqual([SEED_QUESTS.find((q) => q.id === "seed/git-basics")!.resumeBullet]);
    await addAiQuest(store, aiQuest, "2026-11-22");
    await setQuestStatus(store, aiQuest.id, "done");
    expect(await resumeBullets(store)).toEqual([aiQuest.resumeBullet, SEED_QUESTS.find((q) => q.id === "seed/git-basics")!.resumeBullet]);
    await setQuestStatus(store, "seed/git-basics", "todo");
    expect(await resumeBullets(store)).toEqual([aiQuest.resumeBullet]);
  });

  it("throws for an unknown quest id or status, and stores nothing", async () => {
    await expect(setQuestStatus(store, "seed/nope", "done")).rejects.toThrow("quest not found");
    await expect(setQuestStatus(store, "seed/git-basics", "finished" as never)).rejects.toThrow("invalid status");
    expect(await store.get(KEYS.quests)).toBeNull();
  });

  it("keeps AI quests when a status changes, and both of two concurrent changes", async () => {
    await addAiQuest(store, aiQuest, "2026-11-22");
    await Promise.all([setQuestStatus(store, aiQuest.id, "doing"), setQuestStatus(store, "seed/git-basics", "done")]);
    const state = await store.get<QuestState>(KEYS.quests);
    expect(state?.aiQuests.map((q) => q.id)).toEqual([aiQuest.id]);
    expect(state?.status).toEqual({ [aiQuest.id]: "doing", "seed/git-basics": "done" });
  });

  it("records the week an AI quest was made for, and finds it by week", async () => {
    await addAiQuest(store, aiQuest, "2026-11-22");
    const state = await store.get<QuestState>(KEYS.quests);
    expect(state?.aiQuests[0].week).toBe("2026-11-22");
    expect(hasQuestForWeek(state, "2026-11-22")).toBe(true);
    expect(hasQuestForWeek(state, "2026-11-29")).toBe(false);
    expect(hasQuestForWeek(null, "2026-11-22")).toBe(false);
  });
});
