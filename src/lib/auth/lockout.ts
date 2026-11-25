import { KEYS, type Store } from "@/lib/store";

// Attempt timestamps (ms) under KEYS.authFails. The counter is global, not per client.
// Five inside 15 minutes locks logins.

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

/**
 * Atomically reserves one passcode check. In a single store.update: prune to the last 15 minutes;
 * if 5 or more remain, leave the list unchanged and return false; otherwise append `now` and
 * return true. Only a reserved attempt may check the passcode, so at most 5 checks happen per
 * window however many requests arrive at once. A wrong attempt keeps its entry as the recorded
 * failure; a correct one calls clearFailures.
 */
export async function reserveAttempt(store: Store, now: Date): Promise<boolean> {
  let allowed = false;
  await store.update<number[]>(KEYS.authFails, (current) => {
    const recent = (current ?? []).filter((t) => t > now.getTime() - WINDOW_MS);
    allowed = recent.length < MAX_FAILURES;
    return allowed ? [...recent, now.getTime()] : (current ?? []);
  });
  return allowed;
}

export async function clearFailures(store: Store): Promise<void> {
  await store.set<number[]>(KEYS.authFails, []);
}
