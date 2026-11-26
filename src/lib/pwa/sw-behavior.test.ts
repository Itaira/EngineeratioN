// @vitest-environment node
import { readFileSync } from "node:fs";
import { CACHE_VERSION } from "./cache-rules";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { MAX_ENTRIES } from "./cache-rules";

// Runs public/sw.js itself against a small fake of the worker globals and the Cache API.
const ORIGIN = "https://app.example";
type Listener = (event: Record<string, unknown>) => void;

type FetchArg = { url: string } | string;
const urlOf = (req: FetchArg) => (typeof req === "string" ? req : req.url);

function loadWorker(fetchImpl: (req: FetchArg, init?: Record<string, unknown>) => Promise<unknown>) {
  const listeners: Record<string, Listener> = {};
  const stores = new Map<string, Map<string, unknown>>();
  const cacheOf = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      put: async (req: FetchArg, res: unknown) => void m.set(urlOf(req), res),
      delete: async (req: FetchArg) => m.delete(urlOf(req)),
      keys: async () => [...m.keys()].map((url) => ({ url })),
    };
  };
  class FakeResponse {
    constructor(public body: unknown, public init: { status?: number; headers?: unknown } = {}) {}
    status = this.init.status ?? 200;
    static error = () => new FakeResponse(null, { status: 0 });
  }
  const sandbox = {
    self: { location: { origin: ORIGIN }, addEventListener: (t: string, fn: Listener) => void (listeners[t] = fn), skipWaiting() {}, clients: { claim: async () => {} } },
    caches: {
      open: async (n: string) => cacheOf(n),
      keys: async () => [...stores.keys()],
      delete: async (n: string) => stores.delete(n),
      match: async (req: { url: string }) => [...stores.values()].map((m) => m.get(req.url)).find(Boolean),
    },
    fetch: fetchImpl,
    Response: FakeResponse,
    URL,
  };
  vm.runInNewContext(readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8"), sandbox);
  async function fetchEvent(req: { url: string; method?: string; mode?: string }) {
    let response: Promise<unknown> | undefined;
    const waits: Promise<unknown>[] = [];
    listeners.fetch({ request: { method: "GET", mode: "cors", ...req }, respondWith: (p: Promise<unknown>) => (response = p), waitUntil: (p: Promise<unknown>) => waits.push(p) });
    const result = response ? await response : undefined;
    await Promise.all(waits);
    return { handled: response !== undefined, result };
  }
  async function message(data: unknown) {
    const waits: Promise<unknown>[] = [];
    listeners.message({ data, waitUntil: (p: Promise<unknown>) => waits.push(p) });
    await Promise.all(waits);
  }
  return { fetchEvent, message, stores, listeners };
}

const okResponse = (url: string, over: Record<string, unknown> = {}) => ({ status: 200, type: "basic", redirected: false, url, clone() { return this; }, ...over });

describe("public/sw.js behaviour", () => {
  it("serves the cached page when the network fails, and the offline page for one never visited", async () => {
    let online = true;
    const w = loadWorker(async (req) => {
      if (!online) throw new TypeError("offline");
      return okResponse(urlOf(req));
    });
    const home = { url: `${ORIGIN}/`, mode: "navigate" };
    const first = await w.fetchEvent(home);
    expect(first.handled).toBe(true);
    online = false;
    const cached = await w.fetchEvent(home);
    expect((cached.result as { url: string }).url).toBe(`${ORIGIN}/`);
    const never = (await w.fetchEvent({ url: `${ORIGIN}/archive`, mode: "navigate" })).result as { status: number; body: string };
    expect(never.status).toBe(503);
    expect(never.body).toContain("אין חיבור");
    expect(never.body).toContain('dir="rtl"');
  });

  it("does not cache a navigation that was redirected to /login", async () => {
    const w = loadWorker(async () => okResponse(`${ORIGIN}/login`, { redirected: true }));
    await w.fetchEvent({ url: `${ORIGIN}/`, mode: "navigate" });
    expect([...w.stores.values()].flatMap((m) => [...m.keys()])).toEqual([]);
  });

  it("leaves POSTs, /api and /login alone", async () => {
    const w = loadWorker(async (req) => okResponse(urlOf(req)));
    expect((await w.fetchEvent({ url: `${ORIGIN}/`, mode: "navigate", method: "POST" })).handled).toBe(false);
    expect((await w.fetchEvent({ url: `${ORIGIN}/api/ask`, mode: "navigate" })).handled).toBe(false);
    expect((await w.fetchEvent({ url: `${ORIGIN}/login`, mode: "navigate" })).handled).toBe(false);
  });

  it("keeps the cache bounded, dropping the oldest entries", async () => {
    const w = loadWorker(async (req) => okResponse(urlOf(req)));
    for (let i = 0; i < MAX_ENTRIES + 5; i++) await w.fetchEvent({ url: `${ORIGIN}/_next/static/c${i}.js` });
    const [urls] = [...w.stores.values()].map((m) => [...m.keys()]);
    expect(urls).toHaveLength(MAX_ENTRIES);
    expect(urls[0]).toBe(`${ORIGIN}/_next/static/c5.js`);
  });

  it("activate deletes older versions; the clear-caches message deletes them all", async () => {
    const w = loadWorker(async (req) => okResponse(urlOf(req)));
    w.stores.set("engineeration-v0", new Map());
    w.stores.set("unrelated", new Map());
    await w.fetchEvent({ url: `${ORIGIN}/_next/static/a.js` });
    const wait = async (type: string, event: Record<string, unknown>) => {
      const waits: Promise<unknown>[] = [];
      w.listeners[type]({ ...event, waitUntil: (p: Promise<unknown>) => waits.push(p) });
      await Promise.all(waits);
    };
    await wait("activate", {});
    expect([...w.stores.keys()].sort()).toEqual([CACHE_VERSION, "unrelated"]);
    await wait("message", { data: { type: "clear-caches" } });
    expect([...w.stores.keys()]).toEqual(["unrelated"]);
  });

  it("warm: fetches each listed page with credentials and stores the cacheable ones", async () => {
    const calls: { url: string; init?: Record<string, unknown> }[] = [];
    const w = loadWorker(async (req, init) => {
      calls.push({ url: urlOf(req), init });
      return okResponse(urlOf(req));
    });
    await w.message({ type: "warm", urls: ["/lesson/2026-11-26/spark", "/signal/2026-11-26"] });
    expect(calls.map((c) => c.url)).toEqual([`${ORIGIN}/lesson/2026-11-26/spark`, `${ORIGIN}/signal/2026-11-26`]);
    expect(calls.every((c) => c.init?.credentials === "same-origin")).toBe(true);
    expect([...w.stores.get(CACHE_VERSION)!.keys()].sort()).toEqual([
      `${ORIGIN}/lesson/2026-11-26/spark`,
      `${ORIGIN}/signal/2026-11-26`,
    ]);
  });

  it("warm: skips a response redirected to /login, and never fetches /api, /login or other origins", async () => {
    const fetched: string[] = [];
    const w = loadWorker(async (req) => {
      fetched.push(urlOf(req));
      return urlOf(req).endsWith("/spark") ? okResponse(`${ORIGIN}/login`, { redirected: true }) : okResponse(urlOf(req));
    });
    await w.message({
      type: "warm",
      urls: ["/lesson/2026-11-26/spark", "/api/ask", "/login", "//evil.example/x", "https://evil.example/x", 42],
    });
    expect(fetched).toEqual([`${ORIGIN}/lesson/2026-11-26/spark`]);
    expect([...w.stores.values()].flatMap((m) => [...m.keys()])).toEqual([]);
  });

  it("warm: an offline navigation to a warmed page is answered from the cache", async () => {
    let online = true;
    const w = loadWorker(async (req) => {
      if (!online) throw new TypeError("offline");
      return okResponse(urlOf(req), { body: "lesson html" });
    });
    await w.message({ type: "warm", urls: ["/lesson/2026-11-26/wider"] });
    online = false;
    const { result } = await w.fetchEvent({ url: `${ORIGIN}/lesson/2026-11-26/wider`, mode: "navigate" });
    expect(result).toMatchObject({ status: 200, url: `${ORIGIN}/lesson/2026-11-26/wider`, body: "lesson html" });
  });

  it("warm: a failed fetch is skipped without breaking the others", async () => {
    const w = loadWorker(async (req) => {
      if (urlOf(req).endsWith("/spark")) throw new TypeError("network");
      return okResponse(urlOf(req));
    });
    await w.message({ type: "warm", urls: ["/lesson/2026-11-26/spark", "/founder/2026-11-26"] });
    expect([...w.stores.get(CACHE_VERSION)!.keys()]).toEqual([`${ORIGIN}/founder/2026-11-26`]);
  });
});
