import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { KEYS } from "@/lib/store";
import { costUsd, getUsage, onDemandGate, recordUsage } from "./budget";
import type { UsageLedger } from "./budget";

const D = "2026-11-26";
const u = { input_tokens: 0, output_tokens: 0 };

describe("costUsd", () => {
  it("prices input at $2 and output at $10 per MTok", () => {
    expect(costUsd({ input_tokens: 1_000_000, output_tokens: 1_000_000 })).toBeCloseTo(12);
  });
  it("prices cache reads at $0.10 per MTok, and treats null/missing as zero", () => {
    expect(costUsd({ input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 })).toBeCloseTo(0.1);
    expect(costUsd({ input_tokens: 0, output_tokens: 0, cache_read_input_tokens: null })).toBe(0);
  });
});

describe("recordUsage / getUsage", () => {
  it("returns an empty ledger for a month with no records", async () => {
    expect(await getUsage(new MemoryStore(), "2026-11")).toEqual({ costUsd: 0, byKind: {}, onDemandByDay: {} });
  });

  it("accumulates cost and per-kind calls without rounding", async () => {
    const s = new MemoryStore();
    await recordUsage(s, D, "drop", { input_tokens: 1000, output_tokens: 500 });
    await recordUsage(s, D, "drop", { input_tokens: 1000, output_tokens: 500 });
    const l = await getUsage(s, "2026-11");
    expect(l.costUsd).toBe(2 * costUsd({ input_tokens: 1000, output_tokens: 500 }));
    expect(l.byKind.drop?.calls).toBe(2);
  });

  it("counts on-demand kinds per day, and never drop or factcheck", async () => {
    const s = new MemoryStore();
    await recordUsage(s, D, "drop", u);
    await recordUsage(s, D, "factcheck", u);
    expect((await getUsage(s, "2026-11")).onDemandByDay).toEqual({});
    await recordUsage(s, D, "ask", u);
    await recordUsage(s, D, "stress-test", u);
    await recordUsage(s, D, "founder-pushback", u);
    expect((await getUsage(s, "2026-11")).onDemandByDay).toEqual({ [D]: 3 });
  });

  it("keeps months apart", async () => {
    const s = new MemoryStore();
    await recordUsage(s, "2026-12-01", "ask", { input_tokens: 1_000_000, output_tokens: 0 });
    expect((await getUsage(s, "2026-11")).costUsd).toBe(0);
    expect((await getUsage(s, "2026-12")).costUsd).toBeCloseTo(2);
  });

  it("loses nothing under concurrent calls", async () => {
    const s = new MemoryStore();
    await Promise.all(Array.from({ length: 25 }, () => recordUsage(s, D, "ask", { input_tokens: 1_000_000, output_tokens: 0 })));
    const l = await getUsage(s, "2026-11");
    expect(l.byKind.ask?.calls).toBe(25);
    expect(l.onDemandByDay[D]).toBe(25);
    expect(l.costUsd).toBeCloseTo(50);
  });
});

describe("onDemandGate", () => {
  it("allows with the remaining count when nothing is recorded", async () => {
    expect(await onDemandGate(new MemoryStore(), D)).toEqual({ allowed: true, remainingToday: 30 });
  });

  it("blocks at 30 on-demand calls that day, and allows the next day", async () => {
    const s = new MemoryStore();
    for (let i = 0; i < 29; i++) await recordUsage(s, D, "ask", u);
    expect(await onDemandGate(s, D)).toEqual({ allowed: true, remainingToday: 1 });
    await recordUsage(s, D, "ask", u);
    expect(await onDemandGate(s, D)).toEqual({ allowed: false, reason: "daily-cap" });
    expect(await onDemandGate(s, "2026-11-27")).toMatchObject({ allowed: true, remainingToday: 30 });
  });

  it("does not record anything itself", async () => {
    const s = new MemoryStore();
    await onDemandGate(s, D);
    expect(await s.get(KEYS.usage("2026-11"))).toBeNull();
  });

  const seed = (s: MemoryStore, cost: number) =>
    s.set<UsageLedger>(KEYS.usage("2026-11"), { costUsd: cost, byKind: {}, onDemandByDay: {} });

  it("blocks when spend plus the reserve for the days left reaches $15 (4 days left, $1.40 reserve)", async () => {
    const s = new MemoryStore();
    await seed(s, 13.7);
    expect(await onDemandGate(s, D)).toEqual({ allowed: false, reason: "monthly-ceiling" });
  });

  it("allows just under that line", async () => {
    const s = new MemoryStore();
    await seed(s, 13.5);
    expect(await onDemandGate(s, D)).toMatchObject({ allowed: true });
  });

  it("reports the monthly ceiling before the daily cap when both apply", async () => {
    const s = new MemoryStore();
    await s.set<UsageLedger>(KEYS.usage("2026-11"), { costUsd: 15, byKind: {}, onDemandByDay: { [D]: 30 } });
    expect(await onDemandGate(s, D)).toEqual({ allowed: false, reason: "monthly-ceiling" });
  });
});
