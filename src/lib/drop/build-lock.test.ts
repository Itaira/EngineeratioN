import { describe, expect, it, vi } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { FakeRedis } from "@/lib/store/fake-redis";
import { RedisStore } from "@/lib/store/redis-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

const buildDrop = vi.fn();
vi.mock("./build", () => ({ buildDrop: (...a: unknown[]) => buildDrop(...a) }));

const { BUILD_LOCK_STALE_MS, MAX_BUILD_RUNS_PER_DATE, buildDropLocked, skipLine, withBuildLock } = await import("./build-lock");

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
    expect(second).toEqual({ ran: false, skipped: "build in progress" });
    job.resolve();
    expect(await first).toEqual({ ran: true, value: undefined });
    expect(runs).toBe(1);
  });

  it("ignores a stale lock older than six minutes", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.building(DATE), T0);
    expect(BUILD_LOCK_STALE_MS).toBe(6 * 60_000);
    const fresh = await withBuildLock(store, DATE, () => T0 + BUILD_LOCK_STALE_MS - 1, async () => "x");
    expect(fresh).toEqual({ ran: false, skipped: "build in progress" });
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

describe("buildDropLocked", () => {
  // Noon UTC on 2026-11-26 is the same date in Israel.
  const now = new Date("2026-11-26T12:00:00Z");

  it("builds under the lock for the Israel date of `now` and clears it", async () => {
    const store = new MemoryStore();
    buildDrop.mockReset().mockImplementation(async () => {
      expect(await store.get(KEYS.building(DATE))).toBe(T0);
      return sampleDrop;
    });
    const deps = { ai: createFakeAi([]), store, now };
    expect(await buildDropLocked(deps, () => T0)).toEqual({ date: DATE, ran: true, value: sampleDrop });
    expect(buildDrop).toHaveBeenCalledWith(deps);
    expect(await store.get(KEYS.building(DATE))).toBeNull();
  });

  it("does not build while a fresh lock is held", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.building(DATE), T0);
    buildDrop.mockReset();
    expect(await buildDropLocked({ ai: createFakeAi([]), store, now }, () => T0 + 1)).toEqual({ date: DATE, ran: false, skipped: "build in progress" });
    expect(buildDrop).not.toHaveBeenCalled();
  });
});

describe("the build lock on the Redis store (compare-and-set retries re-run the update)", () => {
  // Lets both callers take part in the compare-and-set race before either job may finish.
  const settle = () => new Promise((r) => setTimeout(r, 100));

  it("two concurrent withBuildLock calls: exactly one runs its job", async () => {
    const fake = new FakeRedis();
    const store = new RedisStore(fake, { backoffMs: 1 });
    const gate = deferred();
    let runs = 0;
    const job = async () => {
      runs++;
      await gate.promise;
      return "built";
    };
    const a = withBuildLock(store, DATE, () => T0, job);
    const b = withBuildLock(store, DATE, () => T0 + 1, job);
    await settle();
    gate.resolve();
    const results = await Promise.all([a, b]);
    expect(runs).toBe(1);
    expect(results.filter((r) => r.ran)).toHaveLength(1);
    expect(fake.casConflicts).toBeGreaterThan(0);
    expect(await store.get(KEYS.building(DATE))).toBeNull();
  });

  it("two concurrent buildDropLocked calls: buildDrop runs once", async () => {
    const store = new RedisStore(new FakeRedis(), { backoffMs: 1 });
    const gate = deferred();
    buildDrop.mockReset().mockImplementation(async () => {
      await gate.promise;
      return sampleDrop;
    });
    const deps = { ai: createFakeAi([]), store, now: new Date("2026-11-26T12:00:00Z") };
    const a = buildDropLocked(deps, () => T0);
    const b = buildDropLocked(deps, () => T0 + 1);
    await settle();
    gate.resolve();
    const results = await Promise.all([a, b]);
    expect(buildDrop).toHaveBeenCalledTimes(1);
    expect(results.filter((r) => r.ran)).toHaveLength(1);
  });
});

describe("the retry limit", () => {
  it("allows four build runs per date, then refuses without running the job and leaves no lock", async () => {
    const store = new MemoryStore();
    expect(MAX_BUILD_RUNS_PER_DATE).toBe(4);
    let runs = 0;
    const job = async () => ++runs;
    for (let i = 1; i <= 4; i++) expect(await withBuildLock(store, DATE, () => T0 + i, job)).toEqual({ ran: true, value: i });
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(4);
    expect(await withBuildLock(store, DATE, () => T0 + 5, job)).toEqual({ ran: false, skipped: "retry limit reached" });
    expect(runs).toBe(4);
    expect(await store.get(KEYS.building(DATE))).toBeNull();
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(4);
    // Another date has its own count.
    expect(await withBuildLock(store, "2026-11-27", () => T0, job)).toEqual({ ran: true, value: 5 });
  });

  it("does not count a call skipped because a build was in flight", async () => {
    const store = new MemoryStore();
    const job = deferred();
    const first = withBuildLock(store, DATE, () => T0, () => job.promise);
    await new Promise((r) => setTimeout(r, 0));
    expect(await withBuildLock(store, DATE, () => T0 + 1, async () => 0)).toEqual({ ran: false, skipped: "build in progress" });
    job.resolve();
    await first;
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(1);
  });

  it("counts a run whose job threw", async () => {
    const store = new MemoryStore();
    await expect(withBuildLock(store, DATE, () => T0, async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(1);
  });

  it("buildDropLocked does not call buildDrop at the limit", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.buildRuns(DATE), 4);
    buildDrop.mockReset();
    const now = new Date("2026-11-26T12:00:00Z");
    expect(await buildDropLocked({ ai: createFakeAi([]), store, now }, () => T0)).toEqual({
      date: DATE,
      ran: false,
      skipped: "retry limit reached",
    });
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("counts each run once on the Redis store, however many compare-and-set retries", async () => {
    const store = new RedisStore(new FakeRedis(), { backoffMs: 1 });
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, i) => withBuildLock(store, DATE, () => T0 + i, async () => "x")),
    );
    const ran = results.filter((r) => r.ran).length;
    expect(ran).toBeGreaterThanOrEqual(1);
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(ran);
  });

  it("skipLine says in one line why the script did nothing", () => {
    expect(skipLine(DATE, "build in progress")).toBe("A build of the 2026-11-26 drop is already in progress; nothing to do.");
    expect(skipLine(DATE, "retry limit reached")).toBe(
      "The 2026-11-26 drop has been retried the maximum number of times (4); nothing to do. It will try again tomorrow.",
    );
  });
});

describe("a forced rewrite goes through the same lock and cap", () => {
  const now = new Date("2026-11-26T12:00:00Z");

  it("passes force through to buildDrop, and a plain build does not force", async () => {
    const store = new MemoryStore();
    buildDrop.mockReset().mockResolvedValue(sampleDrop);
    const ai = createFakeAi([]);
    await buildDropLocked({ ai, store, now, force: true }, () => T0);
    expect(buildDrop).toHaveBeenLastCalledWith(expect.objectContaining({ force: true }));
    await buildDropLocked({ ai, store, now }, () => T0 + 1);
    expect(buildDrop.mock.calls.at(-1)?.[0].force).toBeUndefined();
  });

  it("counts as a build run, so a fifth run of the day is refused even when forced", async () => {
    const store = new MemoryStore();
    buildDrop.mockReset().mockResolvedValue(sampleDrop);
    const ai = createFakeAi([]);
    await buildDropLocked({ ai, store, now }, () => T0);
    for (let i = 1; i <= 3; i++) expect(await buildDropLocked({ ai, store, now, force: true }, () => T0 + i)).toMatchObject({ ran: true });
    expect(await store.get(KEYS.buildRuns(DATE))).toBe(4);
    expect(await buildDropLocked({ ai, store, now, force: true }, () => T0 + 9)).toEqual({ date: DATE, ran: false, skipped: "retry limit reached" });
    expect(buildDrop).toHaveBeenCalledTimes(4);
  });

  it("does not run while another build holds the lock", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.building(DATE), T0);
    buildDrop.mockReset();
    expect(await buildDropLocked({ ai: createFakeAi([]), store, now, force: true }, () => T0 + 1)).toEqual({
      date: DATE,
      ran: false,
      skipped: "build in progress",
    });
    expect(buildDrop).not.toHaveBeenCalled();
  });
});

