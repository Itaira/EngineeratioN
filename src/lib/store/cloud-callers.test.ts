// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { attemptLogin } from "@/lib/auth/login";
import { getUsage, recordUsage } from "@/lib/ai/budget";
import { addIdea, addFeedback, listIdeas } from "@/lib/ideas/service";
import { completeLesson, getProgress } from "@/lib/progress/service";
import { KEYS } from "./keys";
import { FakeRedis } from "./fake-redis";
import { RedisStore } from "./redis-store";

// The callers whose correctness depends on `store.update` being atomic, run against the cloud
// store over FakeRedis: every update here really conflicts and re-runs its function.
const cloud = () => {
  const fake = new FakeRedis();
  return { fake, store: new RedisStore(fake, { backoffMs: 1 }) };
};

describe("callers of store.update on the Redis store", () => {
  it("login lockout: 20 concurrent wrong attempts make at most 5 passcode comparisons", async () => {
    const { fake, store } = cloud();
    const env = { APP_PASSCODE: "right-pass", SESSION_SECRET: "s".repeat(40) };
    const now = new Date("2026-11-26T10:00:00Z");
    const compare = vi.fn(() => false);
    const results = await Promise.all(Array.from({ length: 20 }, () => attemptLogin(store, "nope", env, now, compare)));
    expect(results.every((r) => !r.ok)).toBe(true);
    expect(compare.mock.calls.length).toBeLessThanOrEqual(5);
    expect(await store.get<number[]>(KEYS.authFails)).toHaveLength(5);
    expect(fake.casConflicts).toBeGreaterThan(0);
  });

  it("completeLesson: concurrent completions count the streak once and lose no write", async () => {
    const { fake, store } = cloud();
    const today = "2026-11-26";
    await Promise.all([
      ...Array.from({ length: 5 }, () => completeLesson(store, { date: today, section: "spark", today })),
      completeLesson(store, { date: today, section: "wider", today }),
      completeLesson(store, { date: today, section: "signal", today }),
      completeLesson(store, { date: today, section: "founder", today }),
    ]);
    const p = await getProgress(store);
    expect(Object.keys(p.completed).sort()).toEqual([
      "2026-11-26:founder",
      "2026-11-26:signal",
      "2026-11-26:spark",
      "2026-11-26:wider",
    ]);
    expect(p.streak.current).toBe(1);
    expect(p.streak.lastActive).toBe(today);
    expect(fake.casConflicts).toBeGreaterThan(0);
  });

  it("recordUsage: 25 concurrent records are all counted", async () => {
    const { fake, store } = cloud();
    const usage = { input_tokens: 1_000_000, output_tokens: 0 };
    await Promise.all(Array.from({ length: 25 }, () => recordUsage(store, "2026-11-26", "ask", usage)));
    const ledger = await getUsage(store, "2026-11");
    expect(ledger.byKind.ask?.calls).toBe(25);
    expect(ledger.onDemandByDay["2026-11-26"]).toBe(25);
    expect(ledger.costUsd).toBeCloseTo(50);
    expect(fake.casConflicts).toBeGreaterThan(0);
  });

  it("ideas: a feedback write racing another returns the idea as written", async () => {
    const { store } = cloud();
    const now = new Date("2026-11-26T10:00:00Z");
    const idea = await addIdea(store, { title: "T", body: "B", source: "manual", now });
    const results = await Promise.all(Array.from({ length: 5 }, (_, i) => addFeedback(store, idea.id, `f${i}`, now)));
    const [stored] = await listIdeas(store);
    expect(stored.feedback).toHaveLength(5);
    for (const r of results) expect(stored.feedback.map((f) => f.text)).toEqual(expect.arrayContaining(r.feedback.map((f) => f.text)));
  });
});
