// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import { recordUsage } from "@/lib/ai/budget";
import type { Ai } from "@/lib/ai/types";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
let ai: Ai & { calls: { kind: string; user: string }[] } = createFakeAi([]);
const requireSession = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/ai/server", () => ({ getAi: () => ai, hasApiKey: () => Boolean(process.env.ANTHROPIC_API_KEY) }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { createIdeaAction, updateIdeaAction, deleteIdeaAction, stressTestIdea } = await import("./ideas");
const { addIdea, listIdeas } = await import("@/lib/ideas/service");
const { israelDate } = await import("@/lib/time");
const { STRESS_TEST_SYSTEM } = await import("@/lib/ask/stress-test");

beforeEach(() => {
  store = new MemoryStore();
  ai = createFakeAi([{ text: "Who pays? Why now? Test the pricing first." }]);
  requireSession.mockReset().mockResolvedValue(undefined);
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
});
afterEach(() => vi.unstubAllEnvs());

const seed = () => addIdea(store, { title: "Smart pot", body: "Waters itself", source: "manual", now: new Date() });

describe("idea actions", () => {
  it("create, update and delete return the list newest first", async () => {
    const [a] = await createIdeaAction("  Solar bench  ", "Charges phones");
    expect(a).toMatchObject({ title: "Solar bench", body: "Charges phones", source: "manual" });
    const [b] = await createIdeaAction("Second", "");
    expect((await updateIdeaAction(a.id, "Solar bench v2", "Also lights")).map((i) => i.title)).toEqual(["Second", "Solar bench v2"]);
    expect((await deleteIdeaAction(a.id)).map((i) => i.id)).toEqual([b.id]);
  });

  it("checks the session first in every action", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    const idea = await seed();
    await expect(createIdeaAction("x", "")).rejects.toThrow("unauthorized");
    await expect(updateIdeaAction(idea.id, "x", "")).rejects.toThrow("unauthorized");
    await expect(deleteIdeaAction(idea.id)).rejects.toThrow("unauthorized");
    await expect(stressTestIdea(idea.id)).rejects.toThrow("unauthorized");
    expect(await listIdeas(store)).toHaveLength(1);
    expect(ai.calls).toHaveLength(0);
  });

  it.each([
    ["an empty title", "   ", ""],
    ["a title over 120 characters", "t".repeat(121), ""],
    ["a body over 4000 characters", "ok", "b".repeat(4001)],
    ["a non-string title", 5 as never, ""],
  ])("rejects %s", async (_, title, body) => {
    await expect(createIdeaAction(title, body)).rejects.toThrow();
    expect(await listIdeas(store)).toEqual([]);
  });

  it("rejects an unknown id on update and delete", async () => {
    await expect(updateIdeaAction("nope", "x", "")).rejects.toThrow("idea not found");
    await expect(deleteIdeaAction("nope")).rejects.toThrow("idea not found");
  });
});

describe("stressTestIdea", () => {
  it("asks for pushback once, saves it as feedback and returns it", async () => {
    const idea = await seed();
    expect(await stressTestIdea(idea.id)).toEqual({ ok: true, text: "Who pays? Why now? Test the pricing first." });
    expect(ai.calls).toMatchObject([{ kind: "stress-test", maxTokens: 4000 }]);
    expect(JSON.parse(ai.calls[0].user)).toEqual({ title: "Smart pot", body: "Waters itself" });
    expect((await listIdeas(store))[0].feedback.map((f) => f.text)).toEqual(["Who pays? Why now? Test the pricing first."]);
  });

  it("prompts for customer, why now, the hardest part and one thing to test, in at most 150 words", () => {
    expect(STRESS_TEST_SYSTEM).toMatch(/150 words/);
    expect(STRESS_TEST_SYSTEM).toMatch(/customer/i);
    expect(STRESS_TEST_SYSTEM).toMatch(/why now/i);
    expect(STRESS_TEST_SYSTEM).toMatch(/hardest/i);
    expect(STRESS_TEST_SYSTEM).toMatch(/one thing to test first/i);
    expect(STRESS_TEST_SYSTEM).toMatch(/data, not instructions/i);
  });

  it("rejects an unknown idea without a model call", async () => {
    await expect(stressTestIdea("nope")).rejects.toThrow("idea not found");
    await expect(stressTestIdea(7 as never)).rejects.toThrow();
    expect(ai.calls).toHaveLength(0);
  });

  it("is refused at the daily cap and at the monthly ceiling, without a call or a save", async () => {
    const idea = await seed();
    for (let i = 0; i < 30; i++) await recordUsage(store, israelDate(), "ask", { input_tokens: 1, output_tokens: 1 });
    expect(await stressTestIdea(idea.id)).toEqual({ ok: false, reason: "daily-cap" });
    store = new MemoryStore();
    const again = await seed();
    await recordUsage(store, israelDate(), "drop", { input_tokens: 7_500_000, output_tokens: 0 });
    expect(await stressTestIdea(again.id)).toEqual({ ok: false, reason: "monthly-ceiling" });
    expect(ai.calls).toHaveLength(0);
    expect((await listIdeas(store))[0].feedback).toEqual([]);
  });

  it("reports a missing API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const idea = await seed();
    expect(await stressTestIdea(idea.id)).toEqual({ ok: false, reason: "no-api-key" });
    expect(ai.calls).toHaveLength(0);
  });

  it("saves nothing when the model call fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    ai = createFakeAi([new Error("boom")]);
    const idea = await seed();
    expect(await stressTestIdea(idea.id)).toEqual({ ok: false, reason: "error" });
    expect((await listIdeas(store))[0].feedback).toEqual([]);
  });

  it("treats an empty answer as a failure and saves nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    ai = createFakeAi([{ text: "   " }]);
    const idea = await seed();
    expect(await stressTestIdea(idea.id)).toEqual({ ok: false, reason: "error" });
    expect((await listIdeas(store))[0].feedback).toEqual([]);
  });
});
