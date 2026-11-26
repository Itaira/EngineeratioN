import { describe, expect, it } from "vitest";
import { RedisStore } from "./redis-store";
import { FakeRedis } from "./fake-redis";
import { getStore, resetStoreForTests } from "./index";
import { FileStore } from "./file-store";

describe("RedisStore", () => {
  it("prefixes keys with eng: and stores JSON", async () => {
    const fake = new FakeRedis();
    const s = new RedisStore(fake);
    await s.set("progress", { a: 1 });
    expect(fake.data.get("eng:progress")).toBe('{"a":1}');
    expect(await s.keys("")).toEqual(["progress"]);
  });

  it("ignores keys that are not ours and escapes glob characters in the prefix", async () => {
    const fake = new FakeRedis();
    fake.data.set("other:x", "1");
    const s = new RedisStore(fake);
    await s.set("a*b", 1);
    await s.set("axb", 2);
    expect(await s.keys("a*")).toEqual(["a*b"]);
    expect((await s.keys("")).sort()).toEqual(["a*b", "axb"]);
  });

  it("scans with a cursor across several pages", async () => {
    const fake = new FakeRedis(2);
    const s = new RedisStore(fake);
    for (let i = 0; i < 7; i++) await s.set(`drop:${i}`, i);
    expect((await s.keys("drop:")).length).toBe(7);
    expect(fake.scanCalls).toBeGreaterThan(1);
  });

  it("20 concurrent updates conflict, retry, and still end at 20", async () => {
    const fake = new FakeRedis();
    const s = new RedisStore(fake, { backoffMs: 1 });
    await Promise.all(Array.from({ length: 20 }, () => s.update<number>("n", (n) => (n ?? 0) + 1)));
    expect(await s.get("n")).toBe(20);
    expect(fake.casConflicts).toBeGreaterThan(0);
  });

  it("re-runs the update function with the fresh value after a conflict", async () => {
    const fake = new FakeRedis();
    const s = new RedisStore(fake, { backoffMs: 1 });
    await s.set("n", 0);
    const seen: (number | null)[] = [];
    // A competing writer lands between the first attempt's read and its compare-and-set.
    const realEval = fake.eval.bind(fake);
    let rivalWrote = false;
    fake.eval = async (script, keys, args) => {
      if (!rivalWrote) {
        rivalWrote = true;
        fake.data.set("eng:n", "10");
      }
      return realEval(script, keys, args);
    };
    await s.update<number>("n", (n) => {
      seen.push(n);
      return (n ?? 0) + 1;
    });
    expect(rivalWrote).toBe(true);
    expect(seen[0]).toBe(0);
    expect(seen[seen.length - 1]).toBe(10);
    expect(await s.get("n")).toBe(11);
  });

  it("throws a clear error when it cannot commit", async () => {
    const fake = new FakeRedis();
    fake.eval = async () => 0;
    const s = new RedisStore(fake, { maxAttempts: 3, backoffMs: 1 });
    await expect(s.update<number>("n", (n) => (n ?? 0) + 1)).rejects.toThrow(/could not update "n" after 3 attempts/);
  });
});

describe("getStore selection", () => {
  const saved = { ...process.env };
  const reset = () => {
    process.env = { ...saved };
    for (const k of ["VERCEL", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) {
      delete process.env[k];
    }
    resetStoreForTests();
  };

  it("uses the FileStore locally with no store variables", () => {
    reset();
    expect(getStore()).toBeInstanceOf(FileStore);
    process.env = saved;
    resetStoreForTests();
  });

  it("uses RedisStore when the Upstash REST variables are present", () => {
    reset();
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "t";
    expect(getStore()).toBeInstanceOf(RedisStore);
    process.env = saved;
    resetStoreForTests();
  });

  it("accepts the KV_REST_API_* names too", () => {
    reset();
    process.env.KV_REST_API_URL = "https://example.upstash.io";
    process.env.KV_REST_API_TOKEN = "t";
    expect(getStore()).toBeInstanceOf(RedisStore);
    process.env = saved;
    resetStoreForTests();
  });

  it("throws in production when no store variables are set", () => {
    reset();
    process.env.VERCEL = "1";
    expect(() => getStore()).toThrow(/Redis/);
    process.env = saved;
    resetStoreForTests();
  });
});
