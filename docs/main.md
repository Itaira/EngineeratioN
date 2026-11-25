# Engineeration

A personal daily companion that keeps a second-year TAU Electrical Engineering student excited about engineering: a daily EE lesson, a general-knowledge lesson, tech news, skill and resume quests, and founder prompts.

## Current state

**Scaffold built (2026-11-26).** The Next.js 16 app skeleton exists with Tailwind, ESLint and Vitest (jsdom, `@/` alias, jest-dom). Task 2 added the time helpers and the key-value store (smoke test removed). Task 3 added the content schema, lesson validation, links and the widget registry (no UI yet). Task 4 added the curriculum data for the five current courses (`src/data/curriculum/current.ts`, see [content engine](content-engine.md)). Task 5 added the rest of the degree, the ten tracks and ten industry extras (`mandatory.ts`, `tracks.ts`, `extras.ts`; 45 courses, 395 topics in all). Task 6 added progress, the forgiving streak and the syllabus-aware topic picker (`src/lib/progress/`, `src/lib/curriculum/picker.ts`, see [content engine](content-engine.md)). Task 7 added the AI client and budget (`src/lib/ai/`, see [AI and budget](ai-and-budget.md)); it is tested with a fake SDK client only, no API key has been used yet. Task 8 added the news feeds and model-picked digest (`src/lib/news/`, see [content engine](content-engine.md#news)); it is tested with fake feeds and a fake model, and `npm run feeds:check` queries the live feeds. Task 9 added lesson, founder and quest generation with validation retry and fact-check (`src/lib/content/generate/`, see [content engine](content-engine.md#generating-lessons)); it is tested with a fake model only, so the prompts have not yet been run against Claude. Task 10 added the daily drop job (`src/lib/drop/`, the `GET /api/cron/daily` route, `npm run drop:generate` and `npm run seed`, see [daily drop](daily-drop.md)), hardened the plot sandbox against memory exhaustion, and turned off `cacheComponents` and `partialPrefetching`; it is tested with a fake model and fake feeds, and no real drop has been generated yet (no API key), so `npm run seed` stores the sample drop instead. Task 11 added the passcode gate (`src/proxy.ts`, `src/lib/auth/`, `/login`; see [auth](auth.md)). Tasks 12 to 18 follow.

## Running it

- `npm run dev`: start the dev server.
- `npm test`: run Vitest once (`npm run test:watch` for watch mode).
- `npm run build`: production build.
- Copy `.env.example` to `.env.local` and fill it in before any task that calls the model or the cron routes.

## Documents

- [Design](superpowers/specs/2026-11-26-engineeration-design.md): what the app is, why, and the decisions made so far.
- [Implementation plan](superpowers/plans/2026-11-26-engineeration.md): 18 tasks, each with its tests and the interfaces it shares with the others.
- [Curriculum sources](curriculum-sources.md): Itai's current courses with their topics in teaching order, and where the rest of the degree's course list comes from.
- [Storage and time](storage.md): the `Store` interface, key layout, where local data lives, date helpers.
- [Content engine](content-engine.md): card types and caps, lesson rules, the two lesson schemas, the widget catalog, curriculum, picker, news, and how lessons are generated and fact-checked.
- [AI and budget](ai-and-budget.md): the `Ai` interface, request shape, prices, the usage ledger and the on-demand gate.
- [Daily drop](daily-drop.md): how the drop is built, idempotent re-runs, failure isolation and the 240-second section timeout, the cron route's auth, and the generate and seed commands.
- [Passcode gate](auth.md): the passcode and cookie model, lockout, which paths are open, and why every Server Action and route handler calls `requireSession()`.

## Key decisions

- Web app installed to the phone's home screen, hosted on Vercel. Runs on a Mac from the same build.
- Content written by Claude Sonnet 5.5 at medium effort, generated once a day by a scheduled job.
- News fetched from free feeds by plain code. The model only picks and explains.
- Lessons are swipeable cards with visuals and quizzes, not articles.

## Architecture

Built so far: `src/lib/time.ts` (Asia/Jerusalem date strings) and `src/lib/store/` (`Store` interface, `FileStore` in `.data/`, `MemoryStore`, `getStore()`); see [storage](storage.md). `src/lib/content/` (zod schemas, `validateLesson`, `deeperUrl`) and `src/lib/widgets/registry.ts` define every data shape and the widget catalog; see [content engine](content-engine.md). `src/data/curriculum/` holds every course (`current`, `mandatory`, `tracks`, `extras`) behind `COURSES`. `src/lib/progress/` holds `Progress` types, `nextStreak` and the progress service (all writes via `store.update`); `src/lib/curriculum/picker.ts` holds `markerFor`, `seededRng` and the pure `pickSparkTopic`. `src/lib/ai/` holds the `Ai` interface, `createClaudeAi` (lazy SDK client, records usage per call), `createFakeAi`, and the budget ledger and gate; see [AI and budget](ai-and-budget.md). `src/lib/news/` holds `SOURCES`, `fetchFeedItems` (parallel fetch, time window, dedup, caps, ids) and `buildDigest` (model picks by id, code copies title, url and source); see [content engine](content-engine.md#news). `src/lib/content/generate/` holds every content prompt (`prompts.ts`), the sandboxed plot sampler, the fact-check, `generateLesson` (generate, validate, one retry, fact-check, re-validate, fill plots and clamp widgets), the Spark and Wider World specs (daily domain rotation), Founder Mode (teardown and problem alternate by day) and the weekly quest; see [content engine](content-engine.md#generating-lessons). `src/lib/drop/` holds `buildDrop` (keeps `ok` sections, builds the rest in parallel under a 240-second timeout each, saves once, then marks the Spark topic served and stores the Sunday quest) and the readers `getDrop`, `latestDrop`, `listDrops`, `pastTitles`; `src/lib/quests/service.ts` holds `QuestState` and `addAiQuest`; `src/app/api/cron/daily/route.ts` is the bearer-token cron route (`maxDuration` 300); `scripts/generate-drop.ts` and `scripts/seed-sample.ts` run outside Next and load `.env.local` themselves; see [daily drop](daily-drop.md). `next.config.ts` has `cacheComponents` and `partialPrefetching` off: every page is dynamic. `src/proxy.ts` gates every page and `/api/*` route except `/login`, `/api/cron/*` and static assets by verifying the `eng_session` cookie; `src/lib/auth/` holds the session token, lockout and login decision, and `requireSession()` for actions and handlers; see [auth](auth.md). The rest is not built yet. See section 7 of the design and the "Architecture" line at the top of the plan.

Planned shape: a scheduled job builds one drop per day (code picks the topic, free feeds supply news, the model writes structured cards, a second call fact-checks) and saves it to a key-value store. Pages read the store. Every model call goes through one module that records cost and enforces the $15 monthly ceiling.
