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
let session = true;
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/ai/server", () => ({ getAi: () => ai, hasApiKey: () => Boolean(process.env.ANTHROPIC_API_KEY) }));
vi.mock("@/lib/auth/require-session", () => ({
  requireSession: async () => {
    if (!session) throw new Error("unauthorized");
  },
}));

const { POST } = await import("./route");
const { israelDate } = await import("@/lib/time");

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/ask", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
const valid = { date: "2026-11-26", section: "spark", question: "Why odd harmonics?", history: [] };

beforeEach(async () => {
  store = new MemoryStore();
  ai = createFakeAi(["Because a square wave is odd-symmetric."]);
  session = true;
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
  await store.set(KEYS.drop("2026-11-26"), sampleDrop);
});

describe("POST /api/ask", () => {
  it("streams the model's chunks as text", async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
    expect(await res.text()).toBe("Because a square wave is odd-symmetric.");
    expect(ai.calls).toHaveLength(1);
    expect(ai.calls[0]).toMatchObject({ kind: "ask", user: "Why odd harmonics?" });
  });

  it("puts the lesson in the system prompt and cuts history to the last six messages", async () => {
    const seen: Parameters<Ai["stream"]>[0][] = [];
    const inner = createFakeAi(["ok"]);
    ai = { ...inner, stream: (req) => (seen.push(req), inner.stream(req)) };
    const history = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 === 0 ? "user" : "assistant", content: `m${i}` }));
    await (await post({ ...valid, history })).text();
    expect(seen[0].system).toContain("Every wave is a stack of sines");
    expect(seen[0].system).toContain("120 words");
    expect(seen[0].messages.map((m) => m.content)).toEqual(["m4", "m5", "m6", "m7", "m8", "m9", "Why odd harmonics?"]);
  });

  it("returns 429 with the reason and no model call at 30 on-demand calls today", async () => {
    for (let i = 0; i < 30; i++) await recordUsage(store, israelDate(), "ask", { input_tokens: 10, output_tokens: 10 });
    const res = await post(valid);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ reason: "daily-cap" });
    expect(ai.calls).toHaveLength(0);
  });

  it("returns 429 monthly-ceiling when the month's spend is at the limit", async () => {
    await recordUsage(store, israelDate(), "drop", { input_tokens: 0, output_tokens: 1_500_000 });
    const res = await post(valid);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ reason: "monthly-ceiling" });
    expect(ai.calls).toHaveLength(0);
  });

  it("returns 404 for an unknown date, a failed section and a founder problem", async () => {
    expect((await post({ ...valid, date: "2026-11-20" })).status).toBe(404);
    await store.set(KEYS.drop("2026-11-26"), { ...sampleDrop, wider: { status: "failed", error: "x" } });
    expect((await post({ ...valid, section: "wider" })).status).toBe(404);
    expect((await post({ ...valid, section: "founder" })).status).toBe(404);
    expect(ai.calls).toHaveLength(0);
  });

  it("serves a founder teardown's lesson", async () => {
    if (sampleDrop.wider.status !== "ok") throw new Error("fixture");
    await store.set(KEYS.drop("2026-11-26"), {
      ...sampleDrop,
      founder: { status: "ok", data: { kind: "teardown", company: "Mobileye", lesson: { ...sampleDrop.wider.data, section: "founder" } } },
    });
    expect((await post({ ...valid, section: "founder" })).status).toBe(200);
  });

  it.each([
    ["a 501-character question", { question: "q".repeat(501) }],
    ["an empty question", { question: "" }],
    ["a blank question", { question: "   " }],
    ["a missing question", { question: undefined }],
    ["a bad date", { date: "2026-02-30" }],
    ["a bad section", { section: "signal" }],
    ["more than 20 history items", { history: Array.from({ length: 21 }, () => ({ role: "user", content: "x" })) }],
    ["a bad history role", { history: [{ role: "system", content: "x" }] }],
    ["an oversize history message", { history: [{ role: "user", content: "x".repeat(2001) }] }],
  ])("returns 400 for %s", async (_, patch) => {
    const res = await post({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(ai.calls).toHaveLength(0);
  });

  it("accepts a 500-character question", async () => {
    expect((await post({ ...valid, question: "q".repeat(500) })).status).toBe(200);
  });

  it("returns 400 for a body that is not JSON", async () => {
    expect((await post("not json")).status).toBe(400);
  });

  it("returns 401 without a session, before anything else", async () => {
    session = false;
    expect((await post("not json")).status).toBe(401);
    expect(ai.calls).toHaveLength(0);
  });

  it("returns 503 no-api-key when no key is set", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const res = await post(valid);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ reason: "no-api-key" });
    expect(ai.calls).toHaveLength(0);
  });
});
