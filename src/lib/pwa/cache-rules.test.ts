// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as rules from "./cache-rules";

const ORIGIN = "https://app.example";
const req = (p: string, over: { method?: string; mode?: string } = {}) => ({ method: "GET", mode: "cors", url: `${ORIGIN}${p}`, ...over });
const nav = (p: string) => req(p, { mode: "navigate" });
const res = (over: Partial<{ status: number; type: string; redirected: boolean; url: string }> = {}) => ({
  status: 200,
  type: "basic",
  redirected: false,
  url: `${ORIGIN}/`,
  ...over,
});

describe("shouldHandle", () => {
  it("handles same-origin navigations and static assets", () => {
    expect(rules.shouldHandle(nav("/"), ORIGIN)).toBe(true);
    expect(rules.shouldHandle(nav("/lesson/2026-11-26/spark"), ORIGIN)).toBe(true);
    expect(rules.shouldHandle(req("/_next/static/chunks/a.js"), ORIGIN)).toBe(true);
    expect(rules.shouldHandle(req("/icons/icon-192.png"), ORIGIN)).toBe(true);
  });

  it("ignores anything that is not a GET (Server Actions are POSTs)", () => {
    expect(rules.shouldHandle(req("/", { method: "POST", mode: "navigate" }), ORIGIN)).toBe(false);
    expect(rules.shouldHandle(req("/_next/static/a.js", { method: "POST" }), ORIGIN)).toBe(false);
  });

  it("ignores other origins", () => {
    expect(rules.shouldHandle({ method: "GET", mode: "cors", url: "https://cdn.example/_next/static/a.js" }, ORIGIN)).toBe(false);
  });

  it("never touches /api or /login", () => {
    for (const p of ["/api/ask", "/api", "/api/cron/daily", "/login", "/login/", "/login?next=/"]) {
      expect(rules.shouldHandle(nav(p), ORIGIN), p).toBe(false);
    }
    expect(rules.shouldHandle(nav("/loginfo"), ORIGIN)).toBe(true);
  });

  it("ignores same-origin GETs that are neither navigations nor static (data fetches)", () => {
    expect(rules.shouldHandle(req("/lesson/2026-11-26/spark?_rsc=1"), ORIGIN)).toBe(false);
    expect(rules.shouldHandle(req("/manifest.webmanifest"), ORIGIN)).toBe(false);
    expect(rules.shouldHandle(req("/sw.js"), ORIGIN)).toBe(false);
  });
});

describe("isCacheable", () => {
  it("caches a plain 200 same-origin response", () => {
    expect(rules.isCacheable(res())).toBe(true);
  });
  it("refuses errors, opaque responses and partial content", () => {
    expect(rules.isCacheable(res({ status: 500 }))).toBe(false);
    expect(rules.isCacheable(res({ status: 206 }))).toBe(false);
    expect(rules.isCacheable(res({ type: "opaque" }))).toBe(false);
    expect(rules.isCacheable(res({ type: "cors" }))).toBe(false);
  });
  it("refuses a response redirected to the login page (or any redirect)", () => {
    expect(rules.isCacheable(res({ redirected: true, url: `${ORIGIN}/login` }))).toBe(false);
    expect(rules.isCacheable(res({ redirected: true }))).toBe(false);
    expect(rules.isCacheable(res({ url: `${ORIGIN}/login` }))).toBe(false);
  });
});

describe("isWarmable", () => {
  it("accepts same-origin page paths and refuses /api, /login, other origins and non-strings", () => {
    for (const p of ["/", "/lesson/2026-11-26/spark", "/signal/2026-11-26", "/founder/2026-11-26"]) {
      expect(rules.isWarmable(p, ORIGIN), p).toBe(true);
    }
    for (const p of ["/api/ask", "/login", "//evil.example/x", "https://evil.example/x", "lesson", 42, null]) {
      expect(rules.isWarmable(p, ORIGIN), String(p)).toBe(false);
    }
  });
});

describe("public/sw.js mirrors the tested rules", () => {
  const text = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");
  const constant = (name: string): unknown => {
    const m = text.match(new RegExp(`^const ${name} = (.+);$`, "m"));
    if (!m) throw new Error(`sw.js has no \`const ${name} = ...;\` line`);
    return JSON.parse(m[1]);
  };

  it("declares the same constants as cache-rules.ts", () => {
    expect(constant("CACHE_VERSION")).toBe(rules.CACHE_VERSION);
    expect(constant("CACHE_PREFIX")).toBe(rules.CACHE_PREFIX);
    expect(constant("NEVER_CACHE")).toEqual([...rules.NEVER_CACHE]);
    expect(constant("CACHEABLE_PREFIXES")).toEqual([...rules.CACHEABLE_PREFIXES]);
    expect(constant("MAX_ENTRIES")).toBe(rules.MAX_ENTRIES);
    expect(constant("MAX_WARM")).toBe(rules.MAX_WARM);
  });

  it("uses the version as a cache name prefix", () => {
    expect(rules.CACHE_VERSION.startsWith(rules.CACHE_PREFIX)).toBe(true);
  });

  it("points at the tested module and handles push, click, the logout and warm messages", () => {
    expect(text).toContain("src/lib/pwa/cache-rules.ts");
    expect(text).toContain('type === "warm"');
    expect(text).toContain("function isWarmable(path)");
    for (const ev of ["push", "notificationclick", "message", "activate", "fetch"]) expect(text).toContain(`addEventListener("${ev}"`);
  });
});
