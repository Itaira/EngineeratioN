# Passcode gate

One passcode gates the whole app. No accounts. Built in Task 11.

## Model

- `APP_PASSCODE` is the passcode; `SESSION_SECRET` (at least 32 characters) signs the session. If either is unset or empty, login always fails and no session verifies. There is no default value. A `SESSION_SECRET` under 32 characters counts as unset.
- A correct passcode sets the cookie `eng_session`: an HS256 JWT (jose) with only `sub: "owner"`, `iat` and `exp` (90 days). Cookie flags: `httpOnly`, `sameSite: 'lax'`, `path: '/'`, 90-day max age, `secure` in production only so http dev on localhost works.
- `verifySessionToken` accepts only HS256 and never throws (any error is `false`). `checkPasscode` compares SHA-256 digests with `timingSafeEqual`.

## Lockout

Attempt timestamps live under `KEYS.authFails` (a list of ms timestamps). `reserveAttempt` (`lockout.ts`) is one atomic `store.update`: prune to the last 15 minutes; if 5 or more remain, leave the list unchanged and report locked; otherwise append this attempt and report allowed. Only an allowed attempt compares the passcode, so at most 5 comparisons happen per 15-minute window however many requests arrive at once. A wrong passcode keeps its entry as the recorded failure; a correct one clears the list. A locked attempt adds nothing, so the lock lifts 15 minutes after the fifth entry. Wrong and locked show the same message ("Wrong passcode."). The decision lives in `attemptLogin` (`src/lib/auth/login.ts`), which the server action wraps.

The counter is global, not per client: anyone can lock the owner out for 15 minutes with 5 wrong guesses. That is accepted for a single-user app. A network-attached store may leave a small residual race.

## Where the checks run

- `src/proxy.ts` (Next 16's replacement for middleware) verifies the cookie only, no store access. Unauthenticated pages redirect to `/login`; unauthenticated `/api/*` gets a 401 JSON `{"error":"unauthorized"}`; a signed-in visit to `/login` redirects to `/`.
- Open paths: `/login`, `/api/cron/*` (the route checks its own `CRON_SECRET` bearer, see [daily drop](daily-drop.md)), and `/_next/*`, `/favicon.ico`, `/manifest.webmanifest`, `/sw.js`, `/icons/*`. The static ones are excluded in the proxy `matcher`, so the proxy does not run for them.
- The proxy is a convenience, not the lock. Every Server Action and every non-cron route handler must call `await requireSession()` (`src/lib/auth/require-session.ts`) before doing anything; it throws `Error('unauthorized')` when the cookie does not verify. Only `login` and `logout` skip it.
- `logout` (`src/app/login/actions.ts`) deletes the cookie and redirects to `/login`. Settings uses it. Because the service worker keeps copies of visited pages on the phone (see [app UI](app-ui.md#installable-app-and-offline)), the Log out form first calls `clearOfflineCaches()`, which asks the worker to delete every `engineeration-*` cache and deletes them directly. The worker also never touches `/login` or `/api/*`, and never stores a response that was redirected to `/login`.

## Files

`src/lib/auth/session.ts` (token and passcode helpers, no Next imports), `lockout.ts`, `login.ts`, `keypad.ts`, `require-session.ts`; `src/app/login/` (page, form, number pad, actions); `src/proxy.ts`.

## The login screen

- When `APP_PASSCODE` is 4 to 8 digits, the login page shows a phone lock-screen style number pad (`src/app/login/passcode-pad.tsx`): one dot per digit, round keys 0–9, and Delete. It submits by itself on the last digit; there is no Enter button. A wrong passcode clears the dots, shakes them once and shows "Wrong passcode.". A hardware keyboard works too (digits and Backspace).
- For any other passcode the page shows a plain text field with an Enter button.
- `keypadLength` (`src/lib/auth/keypad.ts`) makes that choice. The page is rendered per request and sends only the passcode's length to the browser, never the passcode. Showing the length to a visitor is the same trade a phone lock screen makes.
- Each completed entry is one login attempt, so five mistyped passcodes in 15 minutes lock login for 15 minutes.
