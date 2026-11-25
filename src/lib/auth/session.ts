import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

// Pure session helpers: no Next imports, so they are unit-testable and usable from the proxy.

export const SESSION_COOKIE = "eng_session";
export const SESSION_DAYS = 90;
export const SESSION_MAX_AGE_SECONDS = SESSION_DAYS * 24 * 60 * 60;
const SUBJECT = "owner";
const MIN_SECRET_LENGTH = 32;

const key = (secret: string) => new TextEncoder().encode(secret);
const usableSecret = (secret: string | undefined): secret is string =>
  typeof secret === "string" && secret.length >= MIN_SECRET_LENGTH;

/** Reads the two auth env vars. Null when either is unset, empty, or the secret is under 32 characters. */
export function readSecrets(
  env: Record<string, string | undefined>,
): { passcode: string; secret: string } | null {
  const passcode = env.APP_PASSCODE;
  const secret = env.SESSION_SECRET;
  if (!passcode || !usableSecret(secret)) return null;
  return { passcode, secret };
}

/** HS256 JWT with only a fixed subject, issued-at and a 90-day expiry. */
export async function createSessionToken(secret: string, now: Date): Promise<string> {
  if (!usableSecret(secret)) throw new Error("SESSION_SECRET is missing or too short");
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(SUBJECT)
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_MAX_AGE_SECONDS)
    .sign(key(secret));
}

/** True only for an unexpired HS256 token for the owner signed with this secret. Never throws. */
export async function verifySessionToken(token: string | undefined, secret: string | undefined): Promise<boolean> {
  if (!token || !usableSecret(secret)) return false;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"], subject: SUBJECT });
    return typeof payload.exp === "number";
  } catch {
    return false;
  }
}

/** Constant-time comparison of SHA-256 digests (so lengths do not leak). An empty expected passcode never matches. */
export function checkPasscode(input: string, expected: string): boolean {
  if (!expected) return false;
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(input), digest(expected));
}
