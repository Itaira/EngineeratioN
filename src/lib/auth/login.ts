import type { Store } from "@/lib/store";
import { clearFailures, reserveAttempt } from "./lockout";
import { checkPasscode, createSessionToken, readSecrets } from "./session";

export type LoginResult = { ok: true; token: string } | { ok: false };

/**
 * The login decision. Wrong, locked and misconfigured all return the same `{ ok: false }`.
 * The attempt is reserved atomically before the passcode is compared; while locked nothing is
 * compared or recorded. `compare` is injectable so tests can count comparisons.
 */
export async function attemptLogin(
  store: Store,
  input: string,
  env: Record<string, string | undefined>,
  now: Date,
  compare: (input: string, expected: string) => boolean = checkPasscode,
): Promise<LoginResult> {
  const secrets = readSecrets(env);
  if (!secrets) return { ok: false };
  if (!(await reserveAttempt(store, now))) return { ok: false };
  if (!compare(input, secrets.passcode)) return { ok: false };
  await clearFailures(store);
  return { ok: true, token: await createSessionToken(secrets.secret, now) };
}
