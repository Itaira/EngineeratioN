# Daily drop

The job that assembles each morning's drop. Its one unforgivable failure is the student opening the app and finding nothing new, so one section failing never takes the others down, and running the job again repairs what failed without redoing what worked. See [main](main.md) for the overall picture and [content engine](content-engine.md) for how each section is written.

Files: `src/lib/drop/build.ts` (`buildDrop`, `SECTION_TIMEOUT_MS`), `src/lib/drop/build-lock.ts` (`buildDropLocked`, `withBuildLock`, `BUILD_LOCK_STALE_MS`), `src/lib/drop/read.ts` (`getDrop`, `latestDrop`, `listDrops`, `pastTitles`), `src/lib/quests/service.ts` (`QuestState`, `addAiQuest`; Task 16 adds the rest), `src/app/api/cron/daily/route.ts` (the cron route), `scripts/generate-drop.ts` and `scripts/seed-sample.ts`.

## What `buildDrop({ ai, store, now, fetchImpl?, rng?, force? })` does

1. `date = israelDate(now)`. It loads any drop already stored for that date (`getDrop`).
2. Every section whose stored status is `ok` is kept as is (unless `force`, see [Rewriting today's drop](#rewriting-todays-drop)). The others are built in parallel (`Promise.allSettled`):
   - Progress is read once first; the names of `settings.currentCourseIds` go into every lesson prompt as the courses he is taking now ([content engine](content-engine.md#the-pipeline-generatelessonai-spec)).
   - **Spark**: `pickSparkTopic` on that progress with `seededRng(date)` (or the injected `rng`), then `generateLesson(sparkSpec(pick, pastTitles('spark', 30), currentCourses))`; the pick's bucket is part of the brief.
   - **Wider World**: `generateLesson(widerSpec(date, pastTitles('wider', 60), currentCourses))`.
   - **Signal**: `fetchFeedItems(now, fetchImpl)` then `buildDigest`. With fewer than 5 items it fails as `not enough news`.
   - **Founder**: `generateFounder(date, pastTitles('founder', 60), currentCourses)`.
   - **Quest**: when the stored drop has none and no AI quest in the quests state was made for this week (`week === weekStart(date)`, the week's Sunday), on any day, so a week whose Sunday build failed or never ran still gets one. `generateQuest(last 7 Spark titles, titles of every AI quest in the quests state)`. Otherwise the stored drop's quest (normally `null`) is kept. AI quests stored before weeks were recorded have no `week` and do not count.
3. A section that throws, or runs past the timeout, becomes `{ status: 'failed', error: message }`. A failed quest becomes `null` and logs a warning.
4. The drop is saved once (`drop:<date>`), with `generatedAt = now`.
5. Bookkeeping after the save, only for what the saved drop holds:
   - if Spark is `ok`, its topic is marked served on this date (`markTopicServed`) unless it already is, and a Map request for that topic is cleared (`clearRequestedTopic`, which leaves a newer request for another topic alone);
   - if there is an AI quest, `addAiQuest(store, quest, week)` prepends it to `quests.aiQuests` with its `week` (a quest id already there is not added twice). The `week` lives on the stored entry only, not in the model-facing schema.

It never calls `onDemandGate`: the drop is built even with the monthly ceiling reached (Review Focus 5).

`pastTitles(store, section, limit)` reads stored drops newest first and returns up to `limit` titles of that section, skipping failed ones; a founder title is the teardown lesson title or the problem title.

## Rewriting today's drop

`buildDrop` with `force: true` rebuilds all four sections of today's drop and ignores sections already `ok`, so a drop built before the app went Hebrew can be replaced the same day. `buildDropLocked` passes it through, so the lock and the four-runs-a-day cap apply exactly as for any build: a rewrite is one of the day's runs, and a fifth run is refused. The weekly quest is not a section and follows its usual rule (kept when the week already has one). The Server Action `rewriteToday()` in `src/app/actions/drop.ts` (session first, then the same key check, lock and messages as `generateNow`) calls it; Settings' button with its second-tap confirmation is interface work (Part 2 of the [Hebrew brief](hebrew-brief.md)).

- **Same topic.** The picker only draws unserved topics, so a plain re-pick after Spark was served would choose a second topic. A Spark build therefore first looks for a topic already marked served on this date (`servedToday`) and reuses it, with the bucket recomputed by `courseBucket`. This also covers a rewrite whose Spark failed and is then repaired: the topic is served once, never twice. Marking stays idempotent, so a rewrite does not touch progress.
- **Titles to avoid.** `pastTitles(store, section, limit, excludeDate)`: a rewrite leaves out today's own lessons, so the writer is not told to avoid the lesson it replaces.
- **No second notification.** A forced run does not send the morning notification again.
- **A failed rewrite** leaves that section `failed` like any failed build (it does not keep the old lesson); Today's Try again and the next run repair it.

## Morning notification

After the save and the bookkeeping, `buildDrop` calls `notifyDropReady(store, drop)` (injectable as `deps.notifyDropReady`) once, only when this run built Spark (a Spark kept from an earlier run does not notify again). Any failure, including a throw, is logged with one `console.warn` and never rejects the build. See [app UI](app-ui.md#morning-notification).

## Idempotency

Running `buildDrop` again for the same date rebuilds only the sections that are not `ok`, and the quest only if the week still has none. A Spark that is already `ok` is never re-picked, so no new topic is served. A Spark that failed leaves progress untouched: its topic is not marked served and a pending `requestedTopicId` stays, so the re-run (same seed, same progress) tries the same topic again. Because the bookkeeping is driven by the saved drop and each step is idempotent, a re-run also repairs a mark that was lost after the save. A stored drop that no longer parses as a `Drop` is treated as missing and rebuilt in full.

## Failure isolation and the timeout

Each part is wrapped in a hard timeout of 240 seconds (`SECTION_TIMEOUT_MS`), inside the route's 300-second `maxDuration`, so one hung model call or feed cannot run the function past its limit. A timeout becomes `failed: <section> timed out after 240 s`. The hung call itself is not cancelled; the function simply finishes without it. If every feed is down, Signal alone is failed (Review Focus 3).

## One build at a time

Every caller builds through `buildDropLocked(deps)` (`src/lib/drop/build-lock.ts`): the cron route, `npm run drop:generate` and "Generate now" on Today. It runs `buildDrop` under a per-date lock, so two of them never build the same date at once and pay for it twice. The lock is the store key `building:<date>` (date = `israelDate(deps.now)`) holding the wall-clock start time in ms, taken atomically with `store.update`. A lock younger than 6 minutes (`BUILD_LOCK_STALE_MS`, beyond the route's 300-second limit) means a build is in flight and nothing is built (`ran: false`); an older one is left over from a build that died and is taken over. The lock is cleared when the build ends, also when it throws, but only if it still holds this run's timestamp. **Retry limit.** Holding the lock, a run then counts itself in `buildRuns:<date>` (`store.update`, re-run safe). A date gets at most 4 build runs (`MAX_BUILD_RUNS_PER_DATE`), the two scheduled runs included; a run whose build throws still counts, a call skipped because the lock was held does not. At the limit the lock is released and nothing is built (`skipped: "retry limit reached"`), so a section that keeps failing cannot make repeated presses spend without limit. The drop is still never blocked by the $15 ceiling. What each caller does when the lock is held: the cron route returns 200 `{ date, skipped: "build in progress" }` with no model calls; the script prints one line and exits 0; "Generate now" returns a message and re-renders Today ([app UI](app-ui.md#generate-now)). At the retry limit: the cron route returns 200 `{ date, skipped: "retry limit reached" }`; the script prints one line (`skipLine`) and exits 0; "Generate now" returns "Today's drop has been retried the maximum number of times. It will try again tomorrow." The `KeyLock` behind `store.update` serializes within one process; across processes the atomicity is the store's compare-and-set ([cloud store](storage.md#the-cloud-store)), which re-runs the update function after a conflict, so the function decides `acquired` afresh on every run (it is reset as its first statement). `build-lock.test.ts` races two `withBuildLock` calls and two `buildDropLocked` calls over `RedisStore(FakeRedis)` and checks exactly one builds.

## The cron route: `GET /api/cron/daily`

- `maxDuration = 300`, `dynamic = 'force-dynamic'`.
- Auth: `Authorization: Bearer ${CRON_SECRET}`, compared in constant time (both sides SHA-256 hashed, then `timingSafeEqual`). If `CRON_SECRET` is unset or empty, every request gets 401. The route sits outside the passcode gate, so this check is its only lock.
- Builds with `getStore()` and `createClaudeAi(getStore(), () => new Date())`.
- Builds through `buildDropLocked`. Returns `{ date, statuses: { spark, wider, signal, founder }, quest: boolean }`, and logs one warning line naming any failed sections. If another build of that date holds the lock, returns 200 `{ date, skipped: "build in progress" }` and calls no model; at the retry limit, 200 `{ date, skipped: "retry limit reached" }`. The schedule itself is added in Task 18.

## Running it by hand

- `npm run drop:generate` builds or repairs today's drop (Israel time) with the real model against the local store and prints each section's status. `npm run drop:generate -- --date=2026-11-30` builds for that date (its `now` is noon Israel time on that date). It loads `.env.local` itself; without `ANTHROPIC_API_KEY` it prints one line and exits 1. It also exits 1 if any section failed, and running it again rebuilds only those. If another build of that date holds the lock, or the date has had its 4 build runs, it prints one line and exits 0 without building.
- `npm run seed` writes the **Hebrew** sample drop (`src/test/fixtures/sample-drop-he.ts`: the English fixture `sample-drop.ts` translated, same structure, formulas, plot points, widget and gloss pairs; its Spark headline is "כל גל הוא סכום של סינוסים") under today's date in the local store, replacing any drop stored for today. No key needed. It refuses with one line and exits 1 when any cloud store credential (`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) is set, from the environment or `.env.local`, so the sample can never overwrite a real drop (`seedRefusal` in `scripts/seed-guard.ts`, tested in `scripts/seed-guard.test.ts`).
- To trigger the route locally: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily` with the dev server running.

## Status

Tested with a fake model, fake feeds and (for the ceiling case) the real client over a fake SDK. No real drop has been generated yet: there is no API key on the development machine.
