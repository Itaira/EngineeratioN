import type { Drop } from "@/lib/content/schema";
import { KEYS, type Store } from "@/lib/store";
import { israelDate } from "@/lib/time";
import { buildDrop, type BuildDeps } from "./build";

/** A lock older than this is from a build that died without clearing it (the route's limit is 300 s). */
export const BUILD_LOCK_STALE_MS = 6 * 60_000;

/** Build runs allowed per date, the two scheduled runs included, so a section that keeps failing cannot spend without limit. */
export const MAX_BUILD_RUNS_PER_DATE = 4;

/** Why nothing was built: another build holds the lock, or the date used up its runs. */
export type SkipReason = "build in progress" | "retry limit reached";

export type LockedRun<T> = { ran: true; value: T } | { ran: false; skipped: SkipReason };

/** The one line `npm run drop:generate` prints when it builds nothing. */
export function skipLine(date: string, skipped: SkipReason): string {
  return skipped === "build in progress"
    ? `A build of the ${date} drop is already in progress; nothing to do.`
    : `The ${date} drop has been retried the maximum number of times (${MAX_BUILD_RUNS_PER_DATE}); nothing to do. It will try again tomorrow.`;
}

/** Counts one more run for the date unless it already used them all. Re-run safe, so atomic on the cloud store too. */
async function takeRun(store: Store, date: string): Promise<boolean> {
  let taken = false;
  await store.update<number>(KEYS.buildRuns(date), (current) => {
    taken = false;
    const runs = current ?? 0;
    if (runs >= MAX_BUILD_RUNS_PER_DATE) return runs;
    taken = true;
    return runs + 1;
  });
  return taken;
}

/**
 * Runs `job` unless a build for `date` is already in flight, so "Generate now" pressed twice (or
 * alongside another build that also takes this lock) never starts a second build. The lock is the
 * store key `building:<date>` holding the start time in ms (wall clock). It is taken atomically through
 * `store.update`, ignored once stale, and cleared when the job ends, also on failure. Clearing
 * leaves alone a newer lock that took over after this one went stale.
 *
 * Holding the lock, it then counts the run in `buildRuns:<date>`; once the date has had
 * `MAX_BUILD_RUNS_PER_DATE` runs it releases the lock and skips (`retry limit reached`). A call
 * skipped because the lock was held does not count; a run whose job throws does.
 */
export async function withBuildLock<T>(
  store: Store,
  date: string,
  nowMs: () => number,
  job: () => Promise<T>,
): Promise<LockedRun<T>> {
  const key = KEYS.building(date);
  const startedAt = nowMs();
  let acquired = false;
  // The cloud store re-runs this function after a compare-and-set conflict, so it must decide
  // `acquired` afresh on every run: only the run whose result was written counts.
  await store.update<number | null>(key, (current) => {
    acquired = false;
    if (current !== null && startedAt - current < BUILD_LOCK_STALE_MS) return current;
    acquired = true;
    return startedAt;
  });
  if (!acquired) return { ran: false, skipped: "build in progress" };

  try {
    if (!(await takeRun(store, date))) return { ran: false, skipped: "retry limit reached" };
    return { ran: true, value: await job() };
  } finally {
    await store.update<number | null>(key, (current) => (current === startedAt ? null : current));
  }
}

/**
 * The one way to build a drop: `buildDrop` under the lock for the Israel date of `deps.now`. Used by
 * "Generate now", the cron route and `npm run drop:generate`, so no two of them build the same date at
 * once. `ran: false` means nothing was built: a fresh lock was held or the date's retry limit was reached. The lock is always cleared,
 * also when the build throws (the error is rethrown).
 */
export async function buildDropLocked(
  deps: BuildDeps,
  nowMs: () => number = Date.now,
): Promise<{ date: string } & LockedRun<Drop>> {
  const date = israelDate(deps.now);
  const run = await withBuildLock(deps.store, date, nowMs, () => buildDrop(deps));
  return { date, ...run };
}
