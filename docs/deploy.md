# Deploy

An ordered guide for the owner. Nothing here has been run yet: the app has never been deployed. Do the steps in order from the project folder. No real secret value appears in this repository; each one is created or copied at the step that names it.

What gets deployed: the Next.js app on Vercel, a Redis store from the Vercel Marketplace (Upstash) holding all data ([storage](storage.md#the-cloud-store)), and two daily schedules in `vercel.json` that call `GET /api/cron/daily`. `vercel.json` also sets `"regions": ["fra1"]`, so functions run in Frankfurt, near an EU store and near Israel (pick an EU region for the store in step 3 to match).

## 1. Upgrade the Vercel CLI

```
npm i -g vercel@latest      # installs the newest CLI (this machine had 54.21.1)
vercel --version            # confirms the version
vercel login                # signs you in (opens a browser)
```

## 2. Link the project

```
cd ~/claude-projects/engineeration
vercel link                 # creates or picks the Vercel project and writes .vercel/ (git-ignored)
```

Answer the prompts: create a new project named `engineeration`, keep the detected Next.js settings. Node 22 is selected from `package.json` `engines`.

## 3. Provision the Redis store

```
vercel integration discover --category storage    # read-only: lists storage integrations
vercel install upstash --help                     # read-only: shows the products, plans and options
vercel install upstash/upstash-kv --name engineeration-redis   # creates the Redis store and connects it to the linked project
vercel storage status                             # shows the store and which environments got variables
vercel env ls                                     # lists variable NAMES only (never values)
```

If the CLI offers a plan, pick the free one; if it offers a region, pick one near Israel (Frankfurt or another EU region). If it asks for a billing plan id, `--help` lists them. If a prompt needs the browser, finish it there and rerun nothing: do not run `vercel install` a second time, which can create a second store.

The app reads either of these pairs, whichever the integration set: `KV_REST_API_URL` with `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` with `UPSTASH_REDIS_REST_TOKEN`. Check that `vercel env ls` shows one pair for Production. (`REDIS_URL` is a TCP address the app does not use.) With no pair set, the deployed app refuses to start rather than using the ephemeral filesystem.

## 4. Environment variables for production

| Variable | Where the value comes from |
|---|---|
| `ANTHROPIC_API_KEY` | The Anthropic console, API keys, create a key for this app. |
| `APP_PASSCODE` | Your choice. Long enough that lockout (see [auth](auth.md)) is the only practical guard. |
| `SESSION_SECRET` | Generated below into a shell variable (`openssl rand -base64 48`, at least 32 characters). Not needed again after it is added. |
| `CRON_SECRET` | Generated below into a shell variable (`openssl rand -hex 32`). Vercel sends it as the bearer token on scheduled calls. **You need it again in step 6**, and Vercel will not show it back once it is marked sensitive. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` prints both. Keep the private one secret. |
| `VAPID_SUBJECT` | `mailto:you@example.com` (your address) or an `https:` URL. |

Add each one. Typed values: the CLI asks for the value, so nothing lands in shell history. The two generated secrets: generate each into a shell variable first, add it from the variable, and keep the one you need later:

```
vercel env add ANTHROPIC_API_KEY production      # paste the key, mark it sensitive when asked
vercel env add APP_PASSCODE production

SESSION_SECRET=$(openssl rand -base64 48)        # held only in this terminal
printf '%s' "$SESSION_SECRET" | vercel env add SESSION_SECRET production
unset SESSION_SECRET                             # never needed again

CRON_SECRET=$(openssl rand -hex 32)              # held only in this terminal
printf '%s' "$CRON_SECRET" | vercel env add CRON_SECRET production
# Keep this terminal open until step 6, or save the value in your password manager now:
#   printf '%s\n' "$CRON_SECRET"   (copy it into the password manager, then clear the screen)

vercel env add VAPID_PUBLIC_KEY production
vercel env add VAPID_PRIVATE_KEY production
vercel env add VAPID_SUBJECT production
vercel env ls production                         # confirm all seven plus the Redis pair are listed
```

If the CLI does not take a piped value on your version, run `vercel env add CRON_SECRET production` and paste `$CRON_SECRET`'s value at its prompt (print it once with `printf '%s\n' "$CRON_SECRET"`). This guide has not been run against the CLI.

Do not change VAPID keys later without re-enabling the notification in Settings ([details below](#morning-notification-keys)).

**Preview deployments and local copies share the production store.** If `vercel storage status` shows the Redis variables in Preview too, every preview deployment reads and writes the same drops, progress, ideas and spend as production. The same goes for any local `.env.local` that holds the Redis pair: `npm run dev` and `npm run drop:generate` would then use the production store (`npm run seed` refuses to run while those variables are set, so the sample can never overwrite a real drop). So do not pull the production variables to this machine (`vercel env pull` writes them into a local file); keep local work on the file store in `.data/`.

## 5. Deploy to production

```
vercel deploy --prod        # builds on Vercel and publishes; prints the production URL
```

Vercel registers the two schedules from `vercel.json` when this deployment becomes current:

| Name | Time (Asia/Jerusalem) | Does |
|---|---|---|
| `daily-drop` | 05:00 | Builds today's drop. |
| `daily-drop-repair` | 05:30 | Same route again; it only rebuilds failed or missing sections, so it is a cheap safety net. 30 minutes leave room for the first run to start up to 15 minutes late and run its full 300 seconds, and for its lock to go stale (6 minutes) if it died. |

Vercel adds up to a few minutes of jitter (up to 15 on the Hobby plan), so runs may start a little after the stated time. Both are path schedules with `GET`; Vercel sends `Authorization: Bearer <CRON_SECRET>`, which the route already checks. Check them with `vercel schedules list` and `vercel schedules inspect daily-drop`.

## 6. Run the cron route once by hand

Use your real URL. `$CRON_SECRET` must hold the secret from step 4: in the same terminal it still does. In a new terminal, read it from your password manager without it showing or reaching shell history:

```
read -rs CRON_SECRET        # paste the secret, press Enter (nothing is echoed)
```

Then:

```
curl -s -H "Authorization: Bearer $CRON_SECRET" https://YOUR-APP.vercel.app/api/cron/daily
```

This builds today's drop, so it takes a minute or two and spends real money (a few cents to well under a dollar). A good response is HTTP 200 with JSON like `{"date":"2026-..","statuses":{"spark":"ok","wider":"ok","signal":"ok","founder":"ok"},"quest":false}` (`quest` is `true` when this run made the week's quest, the first build of a week). If a status is `failed`, run the same command again: it repairs only the failed section. `{"skipped":"build in progress"}` means another build is running; wait and retry. `{"skipped":"retry limit reached"}` means today's drop has already had its 4 build runs (the two schedules count); nothing more is built until tomorrow. A 401 means the secret differs from the production one (or `$CRON_SECRET` is empty in this terminal). Then open the app on the phone, log in, and confirm today's drop is there. You can also run `vercel schedules invoke daily-drop` to fire the schedule itself.

### One-time check: the store's compare-and-set on the real Redis

The build lock and the login lockout rely on the Redis store's atomic compare-and-set, which has only been tested against a fake Redis. Check it once, on a day whose drop has not been built yet (so a build takes a minute or more): instead of the single `curl` above, send two at the same moment:

```
for i in 1 2; do curl -s -H "Authorization: Bearer $CRON_SECRET" https://YOUR-APP.vercel.app/api/cron/daily & done; wait; echo
```

Expected: one response comes back within a second or two as `{"date":"…","skipped":"build in progress"}`, and the other a minute or two later with the statuses. That shows two function instances could not both take the lock. If both responses carry statuses, the lock did not hold: do not rely on it, compare Settings' spend for the two builds, and report it. Either way this is safe to run: the worst case is one extra drop build (well under a dollar), and both runs count toward the day's 4 build runs. If today's drop already exists and is complete, both calls return quickly and the check proves nothing; run it on a later day before 05:00, or after a failed section.

## 7. On-phone checklist

On the iPhone, in Safari, on the production URL:

1. Share, then Add to Home Screen. Open the app from its icon.
2. Log in with the passcode.
3. Play the Spark lesson with real finger swipes through every card, including the quiz and the finish.
4. Open a lesson with a widget and drag its sliders in Safari; the page must not scroll or swipe while dragging.
5. On a lesson's last card, ask one question with the keyboard open; the answer should stream and the box stay visible.
6. Settings, turn on "Morning notification", allow the prompt. Then use "Generate today's drop" on a date that still needs building, or wait for the next 05:00 run: a notification arrives when Spark is built.
7. With a connection, open the app on Today (that asks the worker to save today's Spark, Wider World, Signal and Founder pages). Turn on airplane mode, close the app, reopen it from the Home Screen: Today and each of today's sections should still open, including one you never opened, and its cards should swipe. Other pages open offline only if you loaded them online with a full load; the rest show "You're offline". Completing a lesson, Ask and pushback need the connection. See [what works offline](app-ui.md#installable-app-and-offline).

Push needs the app on the Home Screen; Today shows a hint until then.

## 8. Check the spend figure

After the first full drop, compare Settings' spend for the month with the Anthropic console's usage for the same period. Record the real cost of one drop here: `____ USD` (fill in).

`DROP_RESERVE_USD_PER_DAY` is a constant in `src/lib/ai/budget.ts` (currently 0.35), not an environment variable. It is the amount held back for each remaining day of the month so on-demand use never starves the daily drop. If the app's spend figure is off from the console by more than 30%, or the measured cost of one drop differs from 0.35 by more than 30%, edit that constant to the measured drop cost, then:

```
npm test                  # confirms the budget tests still pass with the new value
vercel deploy --prod      # publishes the change
```

## 9. Set the monthly limit in Anthropic

In the Anthropic console, open Settings, Limits, and set a monthly spend limit of $15. The app enforces that ceiling only on on-demand calls (Ask, pushback, stress-test; [AI and budget](ai-and-budget.md)). Scheduled and manual drop builds are never blocked by it; they are capped per day by the retry limit (at most 4 build runs per date), not by the dollar ceiling. The console limit is the backstop for everything.

## 10. Roll back a bad deploy

```
vercel ls                       # lists recent deployments with their URLs
vercel rollback                 # points production at the previous deployment
vercel rollback <deployment-url>   # or at a specific earlier one
```

Data lives in Redis, not in the deployment, so a rollback never loses drops or progress. Schedules follow the deployment that is current, rollbacks included. To fix forward instead, push the fix and run `vercel deploy --prod`.

## Environment variables reference

| Variable | Used for |
|---|---|
| `ANTHROPIC_API_KEY` | Every model call ([AI and budget](ai-and-budget.md)). |
| `APP_PASSCODE`, `SESSION_SECRET` (at least 32 characters) | The passcode gate ([auth](auth.md)). |
| `CRON_SECRET` | Bearer token for `GET /api/cron/daily` ([daily drop](daily-drop.md)). |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) | The Redis store; set by the Marketplace integration. Absent locally, where files in `.data/` are used. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | The morning notification (below). All three are needed: with any missing, Settings says notifications are not configured (no public key) or `notifyDropReady` sends nothing and returns 0. |

## Morning notification keys

No VAPID keys are committed. Generate a pair once, at deployment (step 4). The public key reaches the browser only through the Settings page (a server-rendered prop), so there is no `NEXT_PUBLIC_` variable. Changing the keys later invalidates every saved subscription: turn the notification off and on again in Settings (turning it on removes the old browser subscription first, so it does not get stuck). Push needs HTTPS (the Vercel URL is). To check offline behaviour, see step 7. Log out clears the saved pages ([auth](auth.md)).

## What was actually run (2026-11-26)

The first deployment was done on 2026-11-26. This is what happened, including where it differed from the steps above.

- **Production URL:** https://engineeration.vercel.app (project `engineeration`, scope `itairas-projects`, Hobby plan).
- **CLI:** upgraded from 54.21.1 to 67.0.0 with `npm i -g vercel@latest`.
- **Link:** `vercel link --yes --project engineeration --scope itairas-projects`. It created the project. Its attempt to connect the private GitHub repository failed (the Vercel GitHub app has no access to it), so deployments are made from this folder with `vercel deploy --prod`, not from pushes. `vercel link` also wrote a local `.env.local` holding only a `VERCEL_OIDC_TOKEN`.
- **Redis:** `vercel integration add upstash/upstash-kv --name engineeration-redis --billing-plan free --meta primaryRegion=fra1 --meta autoUpgrade=false -e production --no-env-pull --no-claim`. The first attempt stopped until the Upstash marketplace terms were accepted in the browser; the same command then succeeded. `autoUpgrade=false` matters: the default is to move to a paid plan automatically at the free plan's limits.
- **Variables the store injected (Production only):** `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL`. The app uses the first two. Preview and Development have none, so only production touches the store.
- **Secrets:** `SESSION_SECRET`, `CRON_SECRET` and the VAPID pair were generated and piped straight into `vercel env add <NAME> -e production --sensitive` (the public VAPID key with `--no-sensitive`); nobody has seen their values. `VAPID_SUBJECT` is the production URL. `ANTHROPIC_API_KEY` and `APP_PASSCODE` were typed by the owner at the CLI's prompt. In CLI 67 the environment flag is `-e production`, and a value can be piped on stdin.
- **Schedules:** `vercel schedules list` shows `daily-drop` (`0 5 * * *`) and `daily-drop-repair` (`30 5 * * *`), both `Asia/Jerusalem`, both path targets on `/api/cron/daily`.
- **Triggering a build by hand:** `vercel schedules invoke daily-drop` runs the job with Vercel's own credentials, so `CRON_SECRET` is not needed and step 6's curl is unnecessary. `vercel schedules executions list daily-drop` shows whether it succeeded; `vercel logs -e production --since 15m` shows the job's warning line when any section failed (no line means every section built).
- **Region:** function invocations report `functionRegion: fra1`.
- **First run:** the API key authenticated and Signal and the founder item were built. Spark and Wider World failed with `The compiled grammar is too large`; see [AI and budget](ai-and-budget.md#strict-mode-and-json-mode). After the fix was deployed, the second run returned 200 in 14 seconds and logged no failed sections.
- **Not yet checked:** everything in step 7's on-phone list, and whether the 05:00 schedule fires on its own (the first scheduled run is the morning after deployment).
- **Hebrew version (2026-11-26, evening):** commit `2d2be71` was deployed with `vercel deploy --prod --yes`. The live login page is `<html lang="he" dir="rtl">`, the service worker cache is `engineeration-v3`, `/settings` redirects to the login without a session and `/api/cron/daily` answers 401 without credentials. Today's stored drop is still the English one built earlier; it is replaced by pressing "כתיבה מחדש" (rewrite today's drop) in Settings, which only the owner can do.
