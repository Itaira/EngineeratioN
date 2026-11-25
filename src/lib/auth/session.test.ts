// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SignJWT, decodeJwt } from "jose";
import { SESSION_COOKIE, checkPasscode, createSessionToken, readSecrets, verifySessionToken } from "./session";

const SECRET = "a".repeat(40);
const OTHER = "b".repeat(40);
const DAY = 24 * 60 * 60 * 1000;

describe("session token", () => {
  it("names the cookie eng_session", () => {
    expect(SESSION_COOKIE).toBe("eng_session");
  });

  it("verifies with its secret and fails with another", async () => {
    const token = await createSessionToken(SECRET, new Date());
    expect(await verifySessionToken(token, SECRET)).toBe(true);
    expect(await verifySessionToken(token, OTHER)).toBe(false);
  });

  it("fails for a token created 91 days ago, passes at 89", async () => {
    expect(await verifySessionToken(await createSessionToken(SECRET, new Date(Date.now() - 91 * DAY)), SECRET)).toBe(false);
    expect(await verifySessionToken(await createSessionToken(SECRET, new Date(Date.now() - 89 * DAY)), SECRET)).toBe(true);
  });

  it("carries only subject, issued-at and expiry", async () => {
    const claims = decodeJwt(await createSessionToken(SECRET, new Date()));
    expect(Object.keys(claims).sort()).toEqual(["exp", "iat", "sub"]);
    expect(claims.sub).toBe("owner");
  });

  it("fails for undefined, empty, garbage, and an empty or short secret, without throwing", async () => {
    const token = await createSessionToken(SECRET, new Date());
    expect(await verifySessionToken(undefined, SECRET)).toBe(false);
    expect(await verifySessionToken("", SECRET)).toBe(false);
    expect(await verifySessionToken("not.a.jwt", SECRET)).toBe(false);
    expect(await verifySessionToken(token, "")).toBe(false);
    expect(await verifySessionToken(token, "short")).toBe(false);
  });

  it("rejects a token signed with another algorithm or the wrong subject", async () => {
    const key = new TextEncoder().encode(SECRET);
    const hs512 = await new SignJWT({}).setProtectedHeader({ alg: "HS512" }).setSubject("owner").setExpirationTime("1h").sign(key);
    const noSub = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(key);
    expect(await verifySessionToken(hs512, SECRET)).toBe(false);
    expect(await verifySessionToken(noSub, SECRET)).toBe(false);
  });

  it("refuses to create a token with a missing or short secret", async () => {
    await expect(createSessionToken("short", new Date())).rejects.toThrow();
  });
});

describe("checkPasscode", () => {
  it("accepts equal and rejects different, including different lengths", () => {
    expect(checkPasscode("abc", "abc")).toBe(true);
    expect(checkPasscode("abd", "abc")).toBe(false);
    expect(checkPasscode("abcd", "abc")).toBe(false);
    expect(checkPasscode("", "abc")).toBe(false);
  });

  it("never accepts when the expected passcode is empty", () => {
    expect(checkPasscode("", "")).toBe(false);
  });
});

describe("readSecrets", () => {
  it("returns null for unset, empty or short values", () => {
    expect(readSecrets({})).toBeNull();
    expect(readSecrets({ APP_PASSCODE: "x", SESSION_SECRET: "short" })).toBeNull();
    expect(readSecrets({ APP_PASSCODE: "", SESSION_SECRET: SECRET })).toBeNull();
    expect(readSecrets({ APP_PASSCODE: "x", SESSION_SECRET: SECRET })).toEqual({ passcode: "x", secret: SECRET });
  });
});
