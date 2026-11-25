// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { KEYS } from "@/lib/store";
import { clearFailures, isLocked, registerFailure } from "./lockout";
import { attemptLogin } from "./login";
import { verifySessionToken } from "./session";

const MIN = 60 * 1000;
const t0 = new Date("2026-11-26T10:00:00Z");
const at = (min: number) => new Date(t0.getTime() + min * MIN);

describe("lockout", () => {
  it("locks after five failures and unlocks 16 minutes later", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 4; i++) await registerFailure(store, t0);
    expect(await isLocked(store, t0)).toBe(false);
    await registerFailure(store, t0);
    expect(await isLocked(store, t0)).toBe(true);
    expect(await isLocked(store, at(14))).toBe(true);
    expect(await isLocked(store, at(16))).toBe(false);
  });

  it("prunes failures older than 15 minutes on write", async () => {
    const store = new MemoryStore();
    await registerFailure(store, t0);
    await registerFailure(store, at(20));
    expect(await store.get<number[]>(KEYS.authFails)).toEqual([at(20).getTime()]);
  });

  it("only counts failures inside the window", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 3; i++) await registerFailure(store, t0);
    await registerFailure(store, at(10));
    await registerFailure(store, at(10));
    expect(await isLocked(store, at(10))).toBe(true);
    expect(await isLocked(store, at(16))).toBe(false);
  });

  it("clearFailures resets", async () => {
    const store = new MemoryStore();
    for (let i = 0; i < 5; i++) await registerFailure(store, t0);
    await clearFailures(store);
    expect(await isLocked(store, t0)).toBe(false);
  });
});

describe("attemptLogin", () => {
  const env = { APP_PASSCODE: "right-pass", SESSION_SECRET: "s".repeat(40) };

  it("returns a verifying token for the right passcode and clears failures", async () => {
    const store = new MemoryStore();
    await registerFailure(store, t0);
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
});
