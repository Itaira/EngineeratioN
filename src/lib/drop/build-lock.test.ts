import { describe, expect, it } from "vitest";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { BUILD_LOCK_STALE_MS, withBuildLock } from "./build-lock";

const DATE = "2026-11-26";
const T0 = Date.parse("2026-11-26T05:00:00Z");

function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("withBuildLock", () => {
  it("runs the job, returns its value and clears the lock", async () => {
    const store = new MemoryStore();
    const result = await withBuildLock(store, DATE, () => T0, async () => "built");
    expect(result).toEqual({ ran: true, value: "built" });
    expect(await store.get(KEYS.building(DATE))).toBeNull();
  });

  it("holds the start timestamp while the job runs", async () => {
    const store = new MemoryStore();
    const job = deferred();
    const first = withBuildLock(store, DATE, () => T0, () => job.promise);
    await new Promise((r) => setTimeout(r, 0));
    expect(await store.get(KEYS.building(DATE))).toBe(T0);
    job.resolve();
    await first;
  });

  it("does not start a second build while the first is in flight", async () => {
    const store = new MemoryStore();
    const job = deferred();
    let runs = 0;
    const first = withBuildLock(store, DATE, () => T0, () => {
      runs++;
      return job.promise;
    });
    const second = await withBuildLock(store, DATE, () => T0 + 60_000, async () => {
      runs++;
    });
    expect(second).toEqual({ ran: false });
    expect(runs).toBe(1);
    job.resolve();
    expect(await first).toEqual({ ran: true, value: undefined });
  });

  it("ignores a stale lock older than six minutes", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.building(DATE), T0);
    expect(BUILD_LOCK_STALE_MS).toBe(6 * 60_000);
    const fresh = await withBuildLock(store, DATE, () => T0 + BUILD_LOCK_STALE_MS - 1, async () => "x");
    expect(fresh).toEqual({ ran: false });
    const stale = await withBuildLock(store, DATE, () => T0 + BUILD_LOCK_STALE_MS, async () => "x");
    expect(stale).toEqual({ ran: true, value: "x" });
  });

  it("clears the lock after a failure and rethrows", async () => {
    const store = new MemoryStore();
    await expect(
      withBuildLock(store, DATE, () => T0, async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(await store.get(KEYS.building(DATE))).toBeNull();
    expect(await withBuildLock(store, DATE, () => T0 + 1, async () => "again")).toEqual({ ran: true, value: "again" });
  });

  it("does not clear a newer lock that took over after this one went stale", async () => {
    const store = new MemoryStore();
    const job = deferred();
    const first = withBuildLock(store, DATE, () => T0, () => job.promise);
    await new Promise((r) => setTimeout(r, 0));
    const later = T0 + BUILD_LOCK_STALE_MS + 1;
    const second = deferred();
    const takeover = withBuildLock(store, DATE, () => later, () => second.promise);
    await new Promise((r) => setTimeout(r, 0));
    job.resolve();
    await first;
    expect(await store.get(KEYS.building(DATE))).toBe(later);
    second.resolve();
    await takeover;
    expect(await store.get(KEYS.building(DATE))).toBeNull();
  });

  it("locks each date separately", async () => {
    const store = new MemoryStore();
    const job = deferred();
    const first = withBuildLock(store, DATE, () => T0, () => job.promise);
    expect(await withBuildLock(store, "2026-11-27", () => T0, async () => 1)).toEqual({ ran: true, value: 1 });
    job.resolve();
    await first;
  });
});
