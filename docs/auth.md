# Passcode gate

One passcode gates the whole app. No accounts. Built in Task 11.

## Model

- `APP_PASSCODE` is the passcode; `SESSION_SECRET` (at least 32 characters) signs the session. If either is unset or empty, login always fails and no session verifies. There is no default value. A `SESSION_SECRET` under 32 characters counts as unset.
- A correct passcode sets the cookie `eng_session`: an HS256 JWT (jose) with only `sub: "owner"`, `iat` and `exp` (90 days). Cookie flags: `httpOnly`, `sameSite: 'lax'`, `path: '/'`, 90-day max age, `secure` in production only so http dev on localhost works.
- `verifySessionToken` accepts only HS256 and never throws (any error is `false`). `checkPasscode` compares SHA-256 digests with `timingSafeEqual`.

## Lockout

Failure timestamps live under `KEYS.authFails` (a list of ms timestamps, pruned to the last 15 minutes on each write, via `store.update`). Five inside 15 minutes locks login. While locked the passcode is not checked and no further failure is recorded, so the lock lifts 15 minutes after the fifth failure. A successful login clears the list. Wrong and locked show the same message ("Wrong passcode."). The decision lives in `attemptLogin` (`src/lib/auth/login.ts`), which the server action wraps. The check-then-register sequence is not atomic, so a burst of parallel guesses can slip a few extra attempts past the limit.

## Where the checks run

- `src/proxy.ts` (Next 16's replacement for middleware) verifies the cookie only, no store access. Unauthenticated pages redirect to `/login`; unauthenticated `/api/*` gets a 401 JSON `{"error":"unauthorized"}`; a signed-in visit to `/login` redirects to `/`.
- Open paths: `/login`, `/api/cron/*` (the route checks its own `CRON_SECRET` bearer, see [daily drop](daily-drop.md)), and `/_next/*`, `/favicon.ico`, `/manifest.webmanifest`, `/sw.js`, `/icons/*`. The static ones are excluded in the proxy `matcher`, so the proxy does not run for them.
- The proxy is a convenience, not the lock. Every Server Action and every non-cron route handler must call `await requireSession()` (`src/lib/auth/require-session.ts`) before doing anything; it throws `Error('unauthorized')` when the cookie does not verify. Only `login` and `logout` skip it.
- `logout` (`src/app/login/actions.ts`) deletes the cookie and redirects to `/login`. Settings will use it.

## Files

`src/lib/auth/session.ts` (token and passcode helpers, no Next imports), `lockout.ts`, `login.ts`, `require-session.ts`; `src/app/login/` (page, form, actions); `src/proxy.ts`.
