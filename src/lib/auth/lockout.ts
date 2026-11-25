import { KEYS, type Store } from "@/lib/store";

// Failed-login timestamps (ms) under KEYS.authFails. Five inside 15 minutes locks logins.

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

const recent = (fails: number[] | null, now: Date) => (fails ?? []).filter((t) => t > now.getTime() - WINDOW_MS);

export async function isLocked(store: Store, now: Date): Promise<boolean> {
  return recent(await store.get<number[]>(KEYS.authFails), now).length >= MAX_FAILURES;
}

export async function registerFailure(store: Store, now: Date): Promise<void> {
  await store.update<number[]>(KEYS.authFails, (fails) => [...recent(fails, now), now.getTime()]);
}

export async function clearFailures(store: Store): Promise<void> {
  await store.set<number[]>(KEYS.authFails, []);
}
