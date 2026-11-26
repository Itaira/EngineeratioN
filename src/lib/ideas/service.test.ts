import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { addFeedback, addIdea, deleteIdea, listIdeas, updateIdea } from "./service";

let store = new MemoryStore();
const t = (s: string) => new Date(`2026-11-26T${s}Z`);
beforeEach(() => {
  store = new MemoryStore();
});

describe("ideas service", () => {
  it("adds an idea with an id, empty feedback and the time", async () => {
    const idea = await addIdea(store, { title: "  Smart pot ", body: "Waters itself", source: "manual", now: t("08:00:00") });
    expect(idea).toMatchObject({ title: "Smart pot", body: "Waters itself", source: "manual", feedback: [], createdAt: "2026-11-26T08:00:00.000Z" });
    expect(idea.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("caps the title at 120 characters and the body at 4000", async () => {
    const idea = await addIdea(store, { title: "t".repeat(300), body: "b".repeat(5000), source: "manual", now: t("08:00:00") });
    expect(idea.title).toHaveLength(120);
    expect(idea.body).toHaveLength(4000);
  });

  it("lists newest first", async () => {
    const a = await addIdea(store, { title: "a", body: "", source: "manual", now: t("08:00:00") });
    const b = await addIdea(store, { title: "b", body: "", source: "founder", now: t("09:00:00") });
    expect((await listIdeas(store)).map((i) => i.id)).toEqual([b.id, a.id]);
  });

  it("returns an empty list for a fresh store", async () => {
    expect(await listIdeas(store)).toEqual([]);
  });

  it("updates title and body, leaving the rest", async () => {
    const a = await addIdea(store, { title: "a", body: "x", source: "manual", now: t("08:00:00") });
    const u = await updateIdea(store, a.id, { body: "y" });
    expect(u).toMatchObject({ id: a.id, title: "a", body: "y", createdAt: a.createdAt });
    expect((await updateIdea(store, a.id, { title: " new " })).title).toBe("new");
  });

  it("appends feedback in order", async () => {
    const a = await addIdea(store, { title: "a", body: "x", source: "manual", now: t("08:00:00") });
    await addFeedback(store, a.id, "first", t("08:05:00"));
    const u = await addFeedback(store, a.id, "second", t("08:06:00"));
    expect(u.feedback).toEqual([
      { at: "2026-11-26T08:05:00.000Z", text: "first" },
      { at: "2026-11-26T08:06:00.000Z", text: "second" },
    ]);
  });

  it("deletes an idea", async () => {
    const a = await addIdea(store, { title: "a", body: "", source: "manual", now: t("08:00:00") });
    const b = await addIdea(store, { title: "b", body: "", source: "manual", now: t("08:01:00") });
    await deleteIdea(store, a.id);
    expect((await listIdeas(store)).map((i) => i.id)).toEqual([b.id]);
  });

  it("throws 'idea not found' for an unknown id", async () => {
    await expect(updateIdea(store, "nope", { title: "x" })).rejects.toThrow("idea not found");
    await expect(addFeedback(store, "nope", "x", t("08:00:00"))).rejects.toThrow("idea not found");
    await expect(deleteIdea(store, "nope")).rejects.toThrow("idea not found");
  });

  it("keeps all ten of ten concurrent adds", async () => {
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => addIdea(store, { title: `idea ${i}`, body: "", source: "manual", now: t("08:00:00") })),
    );
    expect(await listIdeas(store)).toHaveLength(10);
  });

  it("rejects a title that is empty after trimming, on add and on update", async () => {
    await expect(addIdea(store, { title: "   ", body: "x", source: "manual", now: t("08:00:00") })).rejects.toThrow("title is required");
    expect(await listIdeas(store)).toEqual([]);
    const a = await addIdea(store, { title: "a", body: "x", source: "manual", now: t("08:00:00") });
    await expect(updateIdea(store, a.id, { title: " \n " })).rejects.toThrow("title is required");
    expect((await listIdeas(store))[0].title).toBe("a");
  });
});
