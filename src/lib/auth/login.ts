import type { Store } from "@/lib/store";
import { clearFailures, isLocked, registerFailure } from "./lockout";
import { checkPasscode, createSessionToken, readSecrets } from "./session";

export type LoginResult = { ok: true; token: string } | { ok: false };

/**
 * The login decision. Wrong, locked and misconfigured all return the same `{ ok: false }`.
 * While locked the passcode is not checked and no further failure is recorded.
 */
export async function attemptLogin(
  store: Store,
  input: string,
  env: Record<string, string | undefined>,
  now: Date,
): Promise<LoginResult> {
  const secrets = readSecrets(env);
  if (!secrets) return { ok: false };
  if (await isLocked(store, now)) return { ok: false };
  if (!checkPasscode(input, secrets.passcode)) {
    await registerFailure(store, now);
    return { ok: false };
  }
  await clearFailures(store);
  return { ok: true, token: await createSessionToken(secrets.secret, now) };
}
