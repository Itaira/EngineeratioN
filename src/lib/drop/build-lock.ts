import { KEYS, type Store } from "@/lib/store";

/** A lock older than this is from a build that died without clearing it (the route's limit is 300 s). */
export const BUILD_LOCK_STALE_MS = 6 * 60_000;

export type LockedRun<T> = { ran: true; value: T } | { ran: false };

/**
 * Runs `job` unless a build for `date` is already in flight, so "Generate now" pressed twice (or
 * alongside another build that also takes this lock) never starts a second build. The lock is the
 * store key `building:<date>` holding the start time in ms. It is taken atomically through
 * `store.update`, ignored once stale, and cleared when the job ends, also on failure. Clearing
 * leaves alone a newer lock that took over after this one went stale.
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
  await store.update<number | null>(key, (current) => {
    if (current !== null && startedAt - current < BUILD_LOCK_STALE_MS) return current;
    acquired = true;
    return startedAt;
  });
  if (!acquired) return { ran: false };

  try {
    return { ran: true, value: await job() };
  } finally {
    await store.update<number | null>(key, (current) => (current === startedAt ? null : current));
  }
}
