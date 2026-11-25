// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { KEYS } from "@/lib/store";
import { clearFailures, reserveAttempt } from "./lockout";
import { attemptLogin } from "./login";
import { verifySessionToken } from "./session";

const MIN = 60 * 1000;
const t0 = new Date("2026-11-26T10:00:00Z");
const at = (min: number) => new Date(t0.getTime() + min * MIN);

describe("reserveAttempt", () => {
  it("allows five attempts in a window, then refuses without adding anything", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) expect(await reserveAttempt(store, t0)).toBe(true);
    const before = await store.get<number[]>(KEYS.authFails);
    expect(await reserveAttempt(store, at(14))).toBe(false);
    expect(await store.get<number[]>(KEYS.authFails)).toEqual(before);
  });

  it("allows again 16 minutes after the fifth and prunes old entries on write", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) await reserveAttempt(store, t0);
    expect(await reserveAttempt(store, at(16))).toBe(true);
    expect(await store.get<number[]>(KEYS.authFails)).toEqual([at(16).getTime()]);
  });

  it("only counts attempts inside the window", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 3; i++) await reserveAttempt(store, t0);
    await reserveAttempt(store, at(10));
    await reserveAttempt(store, at(10));
    expect(await reserveAttempt(store, at(10))).toBe(false);
    expect(await reserveAttempt(store, at(16))).toBe(true);
  });

  it("clearFailures resets", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) await reserveAttempt(store, t0);
    await clearFailures(store);
    expect(await reserveAttempt(store, t0)).toBe(true);
  });
});

describe("attemptLogin", () => {
  const env = { APP_PASSCODE: "right-pass", SESSION_SECRET: "s".repeat(40) };

  it("returns a verifying token for the right passcode and clears failures", async () => {
    const store = new MemoryStore();
    await reserveAttempt(store, t0);
    const r = await attemptLogin(store, "right-pass", env, t0);
    expect(r.ok).toBe(true);
    if (r.ok) expect(await verifySessionToken(r.token, env.SESSION_SECRET)).toBe(true);
    expect(await store.get(KEYS.authFails)).toEqual([]);
  });

  it("registers a failure for a wrong passcode", async () => {
    const store = new MemoryStore();
    expect(await attemptLogin(store, "nope", env, t0)).toEqual({ ok: false });
    expect(await store.get<number[]>(KEYS.authFails)).toHaveLength(1);
  });

  it("locks after five wrong tries and then rejects even the right passcode without a new failure", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) await attemptLogin(store, "nope", env, t0);
    expect(await attemptLogin(store, "right-pass", env, at(1))).toEqual({ ok: false });
    expect(await store.get<number[]>(KEYS.authFails)).toHaveLength(5);
    expect((await attemptLogin(store, "right-pass", env, at(16))).ok).toBe(true);
  });

  it("always fails when the passcode or secret is unset, even for an empty input", async () => {
    const store = new MemoryStore();
    expect(await attemptLogin(store, "", { SESSION_SECRET: env.SESSION_SECRET }, t0)).toEqual({ ok: false });
    expect(await attemptLogin(store, "", { APP_PASSCODE: "", SESSION_SECRET: env.SESSION_SECRET }, t0)).toEqual({ ok: false });
    expect(await attemptLogin(store, "right-pass", { APP_PASSCODE: "right-pass" }, t0)).toEqual({ ok: false });
    expect(await attemptLogin(store, "right-pass", { APP_PASSCODE: "right-pass", SESSION_SECRET: "short" }, t0)).toEqual({ ok: false });
  });

  it("20 simultaneous wrong attempts make at most 5 passcode comparisons and store exactly 5 timestamps", async () => {
    const store = new MemoryStore();
    const compare = vi.fn(() => false);
    const results = await Promise.all(Array.from({ length: 20 }, () => attemptLogin(store, "nope", env, t0, compare)));
    expect(results.every((r) => !r.ok)).toBe(true);
    expect(compare.mock.calls.length).toBeLessThanOrEqual(5);
    expect(await store.get<number[]>(KEYS.authFails)).toHaveLength(5);
  });

  it("20 simultaneous correct attempts succeed at least once and leave the list empty", async () => {
    const store = new MemoryStore();
    const results = await Promise.all(Array.from({ length: 20 }, () => attemptLogin(store, "right-pass", env, t0)));
    expect(results.some((r) => r.ok)).toBe(true);
    expect(await store.get<number[]>(KEYS.authFails)).toEqual([]);
  });

  it("a locked attempt leaves the stored list unchanged", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) await attemptLogin(store, "nope", env, t0);
    const before = await store.get<number[]>(KEYS.authFails);
    await attemptLogin(store, "right-pass", env, at(1));
    expect(await store.get<number[]>(KEYS.authFails)).toEqual(before);
  });
});
