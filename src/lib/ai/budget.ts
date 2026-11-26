import { KEYS } from "@/lib/store";
import type { Store } from "@/lib/store";
import { daysLeftInMonth, monthKey } from "@/lib/time";
import { ON_DEMAND_KINDS } from "./types";
import type { UsageKind } from "./types";

export const MONTHLY_CEILING_USD = 15;
export const ON_DEMAND_DAILY_CAP = 30;
/** Held back for each remaining day of the month so on-demand use never starves the daily drop. */
export const DROP_RESERVE_USD_PER_DAY = 0.35;

const INPUT_USD_PER_TOKEN = 2 / 1_000_000;
const OUTPUT_USD_PER_TOKEN = 10 / 1_000_000;
const CACHE_READ_USD_PER_TOKEN = 0.1 / 1_000_000;

export type TokenUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
};

export type UsageLedger = {
  costUsd: number;
  byKind: Partial<Record<UsageKind, { calls: number; costUsd: number }>>;
  onDemandByDay: Record<string, number>;
};

const emptyLedger = (): UsageLedger => ({ costUsd: 0, byKind: {}, onDemandByDay: {} });

export function costUsd(u: TokenUsage): number {
  return (
    u.input_tokens * INPUT_USD_PER_TOKEN +
    u.output_tokens * OUTPUT_USD_PER_TOKEN +
    (u.cache_read_input_tokens ?? 0) * CACHE_READ_USD_PER_TOKEN
  );
}

const isCount = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

/**
 * The tokens to bill for one response. When `usage.iterations` lists the sampling iterations (a
 * server-side fallback ran: the declined hop is billed too, but the top level reports only the
 * serving one), the sum over them; otherwise the top-level figures. Read defensively: a missing,
 * empty or malformed list means the top level.
 */
export function billedUsage(usage: TokenUsage & { iterations?: unknown }): TokenUsage {
  const its = usage.iterations;
  if (!Array.isArray(its) || its.length === 0) return usage;
  const valid = its.every(
    (it) =>
      typeof it === "object" &&
      it !== null &&
      isCount(it.input_tokens) &&
      isCount(it.output_tokens) &&
      (it.cache_read_input_tokens == null || isCount(it.cache_read_input_tokens)),
  );
  if (!valid) return usage;
  return its.reduce<TokenUsage>(
    (sum, it) => ({
      input_tokens: sum.input_tokens + it.input_tokens,
      output_tokens: sum.output_tokens + it.output_tokens,
      cache_read_input_tokens: (sum.cache_read_input_tokens ?? 0) + (it.cache_read_input_tokens ?? 0),
    }),
    { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0 },
  );
}

/** Adds one completed call to the month's ledger. Goes through store.update so concurrent calls never lose a record. */
export async function recordUsage(store: Store, date: string, kind: UsageKind, u: TokenUsage): Promise<void> {
  const cost = costUsd(u);
  await store.update<UsageLedger>(KEYS.usage(monthKey(date)), (cur) => {
    const ledger = cur ?? emptyLedger();
    const prev = ledger.byKind[kind] ?? { calls: 0, costUsd: 0 };
    const next: UsageLedger = {
      costUsd: ledger.costUsd + cost,
      byKind: { ...ledger.byKind, [kind]: { calls: prev.calls + 1, costUsd: prev.costUsd + cost } },
      onDemandByDay: { ...ledger.onDemandByDay },
    };
    if (ON_DEMAND_KINDS.includes(kind)) next.onDemandByDay[date] = (next.onDemandByDay[date] ?? 0) + 1;
    return next;
  });
}

export async function getUsage(store: Store, month: string): Promise<UsageLedger> {
  return (await store.get<UsageLedger>(KEYS.usage(month))) ?? emptyLedger();
}

/**
 * Check only; records nothing. Callers gate, call the model, and the usage record after the call counts.
 * Blocks on the monthly ceiling when spend plus the drop reserve for the days left reaches $15,
 * and on the daily cap at 30 on-demand calls.
 */
export async function onDemandGate(
  store: Store,
  date: string,
): Promise<{ allowed: true; remainingToday: number } | { allowed: false; reason: "daily-cap" | "monthly-ceiling" }> {
  const ledger = await getUsage(store, monthKey(date));
  if (ledger.costUsd + daysLeftInMonth(date) * DROP_RESERVE_USD_PER_DAY >= MONTHLY_CEILING_USD) {
    return { allowed: false, reason: "monthly-ceiling" };
  }
  const used = ledger.onDemandByDay[date] ?? 0;
  if (used >= ON_DEMAND_DAILY_CAP) return { allowed: false, reason: "daily-cap" };
  return { allowed: true, remainingToday: ON_DEMAND_DAILY_CAP - used };
}
