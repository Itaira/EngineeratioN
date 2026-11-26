import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { MemoryStore } from "./memory-store";
import { FileStore } from "./file-store";
import { RedisStore } from "./redis-store";
import { FakeRedis } from "./fake-redis";
import { KEYS } from "./keys";
import type { Store } from "./types";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "engineeration-store-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const impls: [string, () => Store][] = [
  ["MemoryStore", () => new MemoryStore()],
  ["FileStore", () => new FileStore(dir)],
  ["RedisStore (fake client)", () => new RedisStore(new FakeRedis())],
];

describe.each(impls)("%s contract", (_name, make) => {
  it("returns null for a missing key", async () => {
    expect(await make().get("nope")).toBeNull();
  });
  it("round-trips an object", async () => {
    const s = make();
    await s.set("k", { a: 1, b: ["x"] });
    expect(await s.get("k")).toEqual({ a: 1, b: ["x"] });
  });
  it("keys(prefix) returns only matching original keys", async () => {
    const s = make();
    await s.set(KEYS.drop("2026-11-26"), 1);
    await s.set(KEYS.drop("2026-11-27"), 2);
    await s.set(KEYS.authFails, 3);
    await s.set("a/b", 4);
    expect((await s.keys("drop:")).sort()).toEqual(["drop:2026-11-26", "drop:2026-11-27"]);
    expect(await s.keys("auth:")).toEqual(["auth:fails"]);
    expect(await s.keys("a/")).toEqual(["a/b"]);
    expect((await s.keys("")).length).toBe(4);
  });
  it("serializes 20 concurrent updates on one key", async () => {
    const s = make();
    await Promise.all(
      Array.from({ length: 20 }, () => s.update<number>("n", (n) => (n ?? 0) + 1)),
    );
    expect(await s.get("n")).toBe(20);
  });
  it("update returns the new value and keeps going after a failing fn", async () => {
    const s = make();
    await expect(s.update<number>("n", () => { throw new Error("boom"); })).rejects.toThrow("boom");
    expect(await s.update<number>("n", (n) => (n ?? 0) + 5)).toBe(5);
  });
  it("is safe from caller mutation of returned and stored values", async () => {
    const s = make();
    const input = { list: [1] };
    await s.set("k", input);
    input.list.push(2);
    const got = await s.get<{ list: number[] }>("k");
    expect(got).toEqual({ list: [1] });
    got!.list.push(3);
    expect(await s.get("k")).toEqual({ list: [1] });
    const upd = await s.update<{ list: number[] }>("k", (c) => ({ list: [...c!.list, 9] }));
    upd.list.push(10);
    expect(await s.get("k")).toEqual({ list: [1, 9] });
  });
});

describe("FileStore on disk", () => {
  it("leaves no temp files behind and persists across instances", async () => {
    await new FileStore(dir).set("auth:fails", { n: 1 });
    expect(await new FileStore(dir).get("auth:fails")).toEqual({ n: 1 });
    const files = await readdir(dir);
    expect(files.every((f) => f.endsWith(".json"))).toBe(true);
  });
  it("round-trips awkward keys reversibly", async () => {
    const s = new FileStore(dir);
    const weird = ["a%b", "x/../y", "ü:1", "a b", "."];
    for (const k of weird) await s.set(k, k);
    expect((await s.keys("")).sort()).toEqual([...weird].sort());
    for (const k of weird) expect(await s.get(k)).toBe(k);
  });
});
