// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import { recordUsage } from "@/lib/ai/budget";
import type { Ai } from "@/lib/ai/types";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
let ai: Ai & { calls: unknown[] } = createFakeAi([]);
const requireSession = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/ai/server", () => ({ getAi: () => ai, hasApiKey: () => Boolean(process.env.ANTHROPIC_API_KEY) }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { submitFounderAnswer } = await import("./founder");
const { deleteIdea, listIdeas } = await import("@/lib/ideas/service");
const { getProgress } = await import("@/lib/progress/service");
const { israelDate } = await import("@/lib/time");

const DATE = "2026-11-26";

beforeEach(async () => {
  store = new MemoryStore();
  ai = createFakeAi([{ pushback: "Who pays for this? What is hardest?" }]);
  requireSession.mockReset().mockResolvedValue(undefined);
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
  await store.set(KEYS.drop(DATE), sampleDrop);
});

describe("submitFounderAnswer", () => {
  it("returns the pushback, saves a founder idea with it as feedback and completes the section", async () => {
    expect(await submitFounderAnswer(DATE, "  Soil sensors on a valve  ")).toEqual({ ok: true, pushback: "Who pays for this? What is hardest?" });
    expect(ai.calls).toMatchObject([{ kind: "founder-pushback", maxTokens: 4000 }]);
    const [idea] = await listIdeas(store);
    expect(idea).toMatchObject({ title: "The thirsty greenhouse", body: "Soil sensors on a valve", source: "founder" });
    expect(idea.feedback.map((f) => f.text)).toEqual(["Who pays for this? What is hardest?"]);
    expect((await getProgress(store)).completed[`${DATE}:founder`]).toBeTruthy();
  });

  it("checks the session first", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(submitFounderAnswer(DATE, "x")).rejects.toThrow("unauthorized");
    expect(ai.calls).toHaveLength(0);
  });

  it.each([
    ["a bad date", "2026-02-30", "x"],
    ["an empty answer", DATE, "   "],
    ["a 1001-character answer", DATE, "a".repeat(1001)],
  ])("rejects %s without a model call", async (_, date, answer) => {
    await expect(submitFounderAnswer(date, answer)).rejects.toThrow();
    expect(ai.calls).toHaveLength(0);
  });

  it("is refused at the daily cap, without a call or a save", async () => {
    for (let i = 0; i < 30; i++) await recordUsage(store, israelDate(), "ask", { input_tokens: 1, output_tokens: 1 });
    expect(await submitFounderAnswer(DATE, "x")).toEqual({ ok: false, reason: "daily-cap" });
    expect(ai.calls).toHaveLength(0);
    expect(await listIdeas(store)).toEqual([]);
  });

  it("reports a missing API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await submitFounderAnswer(DATE, "x")).toEqual({ ok: false, reason: "no-api-key" });
    expect(ai.calls).toHaveLength(0);
  });

  it("saves nothing and completes nothing when the model call fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    ai = createFakeAi([new Error("boom")]);
    expect(await submitFounderAnswer(DATE, "x")).toEqual({ ok: false, reason: "error" });
    expect(await listIdeas(store)).toEqual([]);
    expect((await getProgress(store)).completed[`${DATE}:founder`]).toBeUndefined();
  });

  it("rejects a date whose founder item is not a problem", async () => {
    await expect(submitFounderAnswer("2026-11-20", "x")).rejects.toThrow();
  });

  it("once the section is complete, returns the stored pushback without a model call or a second idea", async () => {
    const first = await submitFounderAnswer(DATE, "Soil sensors on a valve");
    expect(first.ok).toBe(true);
    ai = createFakeAi([{ pushback: "A second, paid answer" }]);
    expect(await submitFounderAnswer(DATE, "A different answer")).toEqual(first);
    expect(ai.calls).toHaveLength(0);
    expect(await listIdeas(store)).toHaveLength(1);
  });

  it("once complete, says it was already answered (no call) when that idea has been deleted", async () => {
    await submitFounderAnswer(DATE, "Soil sensors on a valve");
    const [idea] = await listIdeas(store);
    await deleteIdea(store, idea.id);
    ai = createFakeAi([{ pushback: "paid" }]);
    expect(await submitFounderAnswer(DATE, "again")).toEqual({ ok: false, reason: "already-answered" });
    expect(ai.calls).toHaveLength(0);
    expect(await listIdeas(store)).toEqual([]);
  });

  it("checks completion before the gate, so a repeat at the daily cap still gets its pushback", async () => {
    await submitFounderAnswer(DATE, "Soil sensors on a valve");
    for (let i = 0; i < 30; i++) await recordUsage(store, israelDate(), "ask", { input_tokens: 1, output_tokens: 1 });
    expect(await submitFounderAnswer(DATE, "x")).toEqual({ ok: true, pushback: "Who pays for this? What is hardest?" });
  });
});
