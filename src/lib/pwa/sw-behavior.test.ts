// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { MAX_ENTRIES } from "./cache-rules";

// Runs public/sw.js itself against a small fake of the worker globals and the Cache API.
const ORIGIN = "https://app.example";
type Listener = (event: Record<string, unknown>) => void;

function loadWorker(fetchImpl: (req: { url: string }) => Promise<unknown>) {
  const listeners: Record<string, Listener> = {};
  const stores = new Map<string, Map<string, unknown>>();
  const cacheOf = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      put: async (req: { url: string }, res: unknown) => void m.set(req.url, res),
      delete: async (req: { url: string } | string) => m.delete(typeof req === "string" ? req : req.url),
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
  return { fetchEvent, stores, listeners };
}

const okResponse = (url: string, over: Record<string, unknown> = {}) => ({ status: 200, type: "basic", redirected: false, url, clone() { return this; }, ...over });

describe("public/sw.js behaviour", () => {
  it("serves the cached page when the network fails, and the offline page for one never visited", async () => {
    let online = true;
    const w = loadWorker(async (req) => {
      if (!online) throw new TypeError("offline");
      return okResponse(req.url);
    });
    const home = { url: `${ORIGIN}/`, mode: "navigate" };
    const first = await w.fetchEvent(home);
    expect(first.handled).toBe(true);
    online = false;
    const cached = await w.fetchEvent(home);
    expect((cached.result as { url: string }).url).toBe(`${ORIGIN}/`);
    const never = (await w.fetchEvent({ url: `${ORIGIN}/archive`, mode: "navigate" })).result as { status: number; body: string };
    expect(never.status).toBe(503);
    expect(never.body).toContain("offline");
  });

  it("does not cache a navigation that was redirected to /login", async () => {
    const w = loadWorker(async () => okResponse(`${ORIGIN}/login`, { redirected: true }));
    await w.fetchEvent({ url: `${ORIGIN}/`, mode: "navigate" });
    expect([...w.stores.values()].flatMap((m) => [...m.keys()])).toEqual([]);
  });

  it("leaves POSTs, /api and /login alone", async () => {
    const w = loadWorker(async (req) => okResponse(req.url));
    expect((await w.fetchEvent({ url: `${ORIGIN}/`, mode: "navigate", method: "POST" })).handled).toBe(false);
    expect((await w.fetchEvent({ url: `${ORIGIN}/api/ask`, mode: "navigate" })).handled).toBe(false);
    expect((await w.fetchEvent({ url: `${ORIGIN}/login`, mode: "navigate" })).handled).toBe(false);
  });

  it("keeps the cache bounded, dropping the oldest entries", async () => {
    const w = loadWorker(async (req) => okResponse(req.url));
    for (let i = 0; i < MAX_ENTRIES + 5; i++) await w.fetchEvent({ url: `${ORIGIN}/_next/static/c${i}.js` });
    const [urls] = [...w.stores.values()].map((m) => [...m.keys()]);
    expect(urls).toHaveLength(MAX_ENTRIES);
    expect(urls[0]).toBe(`${ORIGIN}/_next/static/c5.js`);
  });

  it("activate deletes older versions; the clear-caches message deletes them all", async () => {
    const w = loadWorker(async (req) => okResponse(req.url));
    w.stores.set("engineeration-v0", new Map());
    w.stores.set("unrelated", new Map());
    await w.fetchEvent({ url: `${ORIGIN}/_next/static/a.js` });
    const wait = async (type: string, event: Record<string, unknown>) => {
      const waits: Promise<unknown>[] = [];
      w.listeners[type]({ ...event, waitUntil: (p: Promise<unknown>) => waits.push(p) });
      await Promise.all(waits);
    };
    await wait("activate", {});
    expect([...w.stores.keys()].sort()).toEqual(["engineeration-v1", "unrelated"]);
    await wait("message", { data: { type: "clear-caches" } });
    expect([...w.stores.keys()]).toEqual(["unrelated"]);
  });
});
