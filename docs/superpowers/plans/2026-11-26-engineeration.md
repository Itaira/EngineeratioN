# Engineeration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A single-user, phone-first web app that serves a fresh daily "drop" (EE lesson, general-knowledge lesson, news, founder prompt, weekly quest) written by Claude Sonnet 5.5, with a curriculum map, quests, an ideas notebook and a forgiving streak.

**Architecture:** A Next.js app on Vercel. A scheduled job builds one `Drop` JSON per day from code-picked topics, free news feeds and structured model output, and stores it in a key-value store. Pages are Server Components reading the store; mutations are Server Actions; all model calls go through one `Ai` interface that records cost. Everything runs locally against a file-backed store and a fake `Ai`; the cloud store and schedule are added in the last task.

**Tech Stack:** Next.js 16.4 (App Router, TypeScript), Tailwind CSS, `motion`, `katex`, `zod`, `@anthropic-ai/sdk`, `mathjs`, `rss-parser`, `jose`, `web-push`, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-26-engineeration-design.md`. Curriculum data source: `docs/curriculum-sources.md`. Read both before any task.

## Global Constraints

- Model is `claude-sonnet-5-5`, `output_config.effort: "medium"`, called from the server only through `src/lib/ai`. No other file imports `@anthropic-ai/sdk`.
- Follow the `claude-api` skill for request shape. Structured output uses `output_config.format` with `zodOutputFormat`. Never send `thinking: {type: "disabled"}`, `budget_tokens`, `temperature`, or a forced `tool_choice`.
- Monthly ceiling `$15`. On-demand cap `30` calls a day. The daily drop is never blocked by on-demand use.
- Timezone is `Asia/Jerusalem` everywhere. A date is a `YYYY-MM-DD` string in that zone.
- The model never writes a URL. News URLs come from feed items; "go deeper" links are built by the app from a query.
- Lessons are English. Hebrew appears only as a term gloss.
- No card may be only a paragraph: text caps are 25 words for a hook, 45 for idea, analogy and real-world text.
- Single user. No accounts. One passcode gates everything except `/login` and `/api/cron/*`.
- Before writing any Next.js code, read the matching page under `node_modules/next/dist/docs/`. Do not rely on remembered Next APIs. Confirm in particular: the request-interception file convention, async `params` and `cookies()`, Server Actions, `manifest.ts`, and the PWA guide.
- Only course names and structure come from the class Drive. Never copy its contents.
- Each task's commit also updates `docs/main.md` ("Current state", "Architecture") and the feature doc named in the task. Commit messages end with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Tests: `npm test` (Vitest). Every task ends green on `npm test` and `npm run build`.

## Review Focus

1. **No drop for today** (opened before 05:00, or the job failed): Today shows the most recent drop with a "today's drop isn't ready" note and a "Generate now" button, never a blank screen. Pinned in Task 12.
2. **A formula that KaTeX cannot parse**: rejected at generation time so it triggers the retry, and rendered as plain text if one still reaches the phone. Pinned in Tasks 5 and 13.
3. **All feeds down or nearly empty**: Signal is marked unavailable and the other four sections are still generated. Pinned in Task 10.
4. **The same lesson completed twice, or on phone and Mac at once**: the streak counts once and neither write is lost. Pinned in Task 6.
5. **Budget ceiling reached mid-month**: on-demand buttons say why they are paused; the daily drop still builds. Pinned in Tasks 7 and 10.

---

### Task 1: Scaffold

**Files:**
- Create: Next.js app at the repo root, `vitest.config.ts`, `src/test/setup.ts`, `.env.example`, `src/test/smoke.test.ts`
- Modify: `docs/main.md`

- [ ] **Step 1:** `git init`, then `npx create-next-app@16.4.6 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes` (the existing `docs/` folder is allowed).
- [ ] **Step 2:** `npm i zod @anthropic-ai/sdk mathjs rss-parser jose web-push katex motion` and `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @types/web-push tsx`.
- [ ] **Step 3:** Add scripts `"test": "vitest run"`, `"test:watch": "vitest"`. Vitest: `jsdom` environment, `@/` alias, setup file importing `@testing-library/jest-dom/vitest`.
- [ ] **Step 4:** Write `.env.example` with `ANTHROPIC_API_KEY`, `APP_PASSCODE`, `SESSION_SECRET`, `CRON_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Add `.data/` and `.env*.local` to `.gitignore`.
- [ ] **Step 5:** Smoke test `expect(1 + 1).toBe(2)`. Run `npm test` and `npm run build`. Expected: both pass.
- [ ] **Step 6:** Commit `chore: scaffold Next.js app with Vitest`.

---

### Task 2: Time helpers and store

**Files:**
- Create: `src/lib/time.ts`, `src/lib/store/types.ts`, `src/lib/store/keys.ts`, `src/lib/store/memory-store.ts`, `src/lib/store/file-store.ts`, `src/lib/store/index.ts`
- Test: `src/lib/time.test.ts`, `src/lib/store/store.contract.test.ts`

**Interfaces — Produces:**

```ts
// time.ts
israelDate(now?: Date): string
addDays(date: string, n: number): string
daysBetween(a: string, b: string): number      // b - a
weekStart(date: string): string                // the Sunday on or before date
monthKey(date: string): string                 // 'YYYY-MM'
daysLeftInMonth(date: string): number          // excludes date itself

// store/types.ts
interface Store {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  update<T>(key: string, fn: (current: T | null) => T): Promise<T>;  // serialized per key
  keys(prefix: string): Promise<string[]>;
}
// store/keys.ts
KEYS = { drop: (d: string) => `drop:${d}`, progress: 'progress', quests: 'quests', ideas: 'ideas',
         usage: (m: string) => `usage:${m}`, flags: 'flags', push: 'push', authFails: 'auth:fails' }
// store/index.ts
getStore(): Store      // FileStore under .data/ unless a cloud store is configured (Task 18)
```

- [ ] **Step 1: Failing tests.**

```ts
expect(israelDate(new Date('2026-11-26T22:30:00Z'))).toBe('2026-11-27');
expect(israelDate(new Date('2026-07-01T20:59:00Z'))).toBe('2026-07-01');   // summer, UTC+3
expect(israelDate(new Date('2026-07-01T21:00:00Z'))).toBe('2026-07-02');
expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
expect(weekStart('2026-11-26')).toBe('2026-11-22');                        // Thursday -> Sunday
expect(daysLeftInMonth('2026-11-26')).toBe(4);
```

Contract suite run against `MemoryStore` and `FileStore` (temp dir): get of a missing key is `null`; set then get round-trips an object; `keys('drop:')` returns only matching keys; 20 concurrent `update(k, n => (n ?? 0) + 1)` calls end at `20`.

- [ ] **Step 2:** Run. Expected: FAIL, modules missing.
- [ ] **Step 3:** Implement. `israelDate` uses `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' })`. `update` serializes with a per-key promise chain.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: time helpers and key-value store`.

---

### Task 3: Widget registry and content schema

**Files:**
- Create: `src/lib/widgets/registry.ts`, `src/lib/content/schema.ts`, `src/lib/content/validate.ts`, `src/lib/content/links.ts`, `src/test/fixtures/sample-drop.ts`
- Test: `src/lib/widgets/registry.test.ts`, `src/lib/content/validate.test.ts`

**Interfaces — Produces:**

```ts
// widgets/registry.ts
WIDGET_IDS = ['fourier-series','complex-plane','distribution','particle-in-box',
              'rc-filter','rlc-resonance','convolution','sampling-aliasing'] as const
type WidgetId = (typeof WIDGET_IDS)[number]
type ParamSpec = { label: string; min: number; max: number; default: number; step: number; unit: string }
WIDGETS: Record<WidgetId, { title: string; description: string; params: Record<string, ParamSpec> }>
clampParams(id: WidgetId, params: { name: string; value: number }[]): Record<string, number>
```

Parameters (name: min–max, default):

| Widget | Parameters |
|---|---|
| `fourier-series` | `wave` 0–2 (0 square, 1 sawtooth, 2 triangle), 0; `harmonics` 1–50, 5 |
| `complex-plane` | `re` −3–3, 1; `im` −3–3, 1; `power` 1–6, 2 |
| `distribution` | `kind` 0–2 (0 binomial, 1 normal, 2 Poisson), 0; `n` 1–100, 20; `p` 0–1, 0.5; `mean` −5–5, 0; `sd` 0.2–5, 1; `lambda` 0.1–20, 4 |
| `particle-in-box` | `n` 1–6, 1; `width_nm` 0.1–5, 1 |
| `rc-filter` | `r_ohm` 100–100000, 1000; `c_uf` 0.01–100, 1 |
| `rlc-resonance` | `r_ohm` 1–1000, 50; `l_mh` 0.1–100, 10; `c_uf` 0.01–100, 1 |
| `convolution` | `width_a` 0.5–3, 1; `width_b` 0.5–3, 1 |
| `sampling-aliasing` | `signal_hz` 1–20, 3; `sample_hz` 1–40, 8 |

```ts
// content/schema.ts — zod schemas plus inferred types. Every field is required; "optional" is `| null`
// (structured outputs need additionalProperties: false, so no records and no optional keys).
type Visual =
  | { kind: 'plot'; expr: string; xMin: number; xMax: number; xLabel: string; yLabel: string;
      points: [number, number][] | null }                    // null from the model, filled by Task 9
  | { kind: 'blocks'; nodes: { id: string; label: string }[]; edges: { from: string; to: string; label: string | null }[] }
  | { kind: 'compare'; left: { title: string; points: string[] }; right: { title: string; points: string[] } }
  | { kind: 'stat'; value: string; label: string }
  | { kind: 'timeline'; events: { when: string; what: string }[] }
  | { kind: 'widget'; widgetId: WidgetId; params: { name: string; value: number }[] }
type Card =
  | { type: 'hook'; emoji: string; text: string }
  | { type: 'idea'; title: string; text: string; formula: string | null; hebrew: { en: string; he: string } | null }
  | { type: 'analogy'; emoji: string; text: string }
  | { type: 'visual'; caption: string; visual: Visual }
  | { type: 'realworld'; title: string; text: string }
  | { type: 'quiz'; question: string; options: string[]; answerIndex: number; explanation: string }
  | { type: 'deeper'; links: { label: string; query: string; site: 'youtube' | 'web' }[] }
type LessonDraft = { title: string; teaser: string; minutes: number; cards: Card[] }
type SectionId = 'spark' | 'wider' | 'signal' | 'founder'
type Lesson = LessonDraft & { section: 'spark' | 'wider' | 'founder'; label: string; topicId: string | null; corrections: number }
type Tag = 'AI' | 'Chips' | 'Science' | 'Space' | 'Energy' | 'Startups' | 'Software'
type Story = { title: string; url: string; source: string; what: string; why: string; tag: Tag }
type NewsDigest = { stories: Story[] }
type FounderItem = { kind: 'teardown'; company: string; lesson: Lesson }
                 | { kind: 'problem'; title: string; scenario: string; question: string }
type Quest = { id: string; title: string; why: string; steps: string[]; resumeBullet: string;
               category: 'tool' | 'project' | 'competition' | 'portfolio' | 'career'; source: 'seed' | 'ai' }
type Section<T> = { status: 'ok'; data: T } | { status: 'failed'; error: string }
type Drop = { date: string; generatedAt: string; spark: Section<Lesson>; wider: Section<Lesson>;
              signal: Section<NewsDigest>; founder: Section<FounderItem>; quest: Quest | null }
// exported schemas: LessonDraftSchema, QuestSchema, DropSchema

// content/validate.ts
validateLesson(draft: LessonDraft, opts: { requireHebrew: boolean }): string[]   // [] means valid
// content/links.ts
deeperUrl(link: { query: string; site: 'youtube' | 'web' }): string
```

Each error string names the rule it breaks; the card-count error is exactly `expected 6–9 cards`, because Task 9 feeds these strings back to the model.

`validateLesson` rules: 6–9 cards; first is `hook`; last is `deeper` with 1–3 links; at least one `visual` and one `quiz`; hook ≤ 25 words; idea, analogy and real-world text ≤ 45 words; quiz has 3–4 options and `answerIndex` in range; a `widget` uses a known id; a non-null `formula` parses with `katex.renderToString(f, { throwOnError: true })`; with `requireHebrew`, at least one idea card has a non-null `hebrew`. `deeperUrl`: YouTube `https://www.youtube.com/results?search_query=`, web `https://www.google.com/search?q=`, query URL-encoded.

- [ ] **Step 1: Failing tests.** One valid 7-card fixture returns `[]`. One test per rule: mutate the fixture, expect exactly one error naming the rule. Plus:

```ts
expect(validateLesson(withFormula('\\frac{1}{'), opts)).toContainEqual(expect.stringContaining('formula'));
expect(clampParams('rc-filter', [{ name: 'r_ohm', value: 9e9 }, { name: 'bogus', value: 1 }]))
  .toEqual({ r_ohm: 100000, c_uf: 1 });
expect(deeperUrl({ query: 'RC filter & Bode', site: 'youtube' }))
  .toBe('https://www.youtube.com/results?search_query=RC%20filter%20%26%20Bode');
expect(DropSchema.safeParse(sampleDrop).success).toBe(true);
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. `sample-drop.ts` is a hand-written complete `Drop` for `2026-11-26`: a Spark on Fourier series using the `fourier-series` widget, a Wider World lesson, five stories, a `problem` founder item and a quest.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: card schema, lesson validation, widget registry`. Start `docs/content-engine.md`.

---

### Task 4: Curriculum for the five current courses

**Files:**
- Create: `src/lib/curriculum/types.ts`, `src/lib/curriculum/index.ts`, `src/data/curriculum/current.ts`
- Test: `src/lib/curriculum/curriculum.test.ts`

**Interfaces — Produces:**

```ts
type Topic = { id: string; title: string; unit: number; brief: string;
               hebrewTerms: { en: string; he: string }[]; widgets: WidgetId[] }
type Course = { id: string; name: string; nameHe: string; kind: 'mandatory' | 'track' | 'extra';
                term: number | null;       // 1 = Y1 A, 2 = Y1 B, 3 = Y2 A, 4 = Y2 B, 5 = Y3; null for track and extra
                track: string | null; maxUnit: number; topics: Topic[] }
COURSES: Course[]
getCourse(id: string): Course | null
getTopic(id: string): { topic: Topic; course: Course } | null
```

Course ids, all `term: 3`: `harmonic-analysis` (units 1–3), `complex-functions` (1–9), `probability-statistics` (1–12), `quantum-solid-state` (1–13), `circuits-linear-systems` (1–13). `unit` is the syllabus's own unit, lecture or week number from `docs/curriculum-sources.md`; a topic spanning "4–5" takes the first. Topic ids are `<courseId>/<slug>`. `brief` is one sentence telling the lesson writer what to cover. Each topic lists two to four `hebrewTerms` taken from the syllabus wording.

- [ ] **Step 1: Failing tests.**

```ts
const ids = ['harmonic-analysis','complex-functions','probability-statistics','quantum-solid-state','circuits-linear-systems'];
for (const id of ids) {
  const c = getCourse(id)!;
  expect(c.term).toBe(3);
  expect(c.topics.length).toBeGreaterThanOrEqual(8);
  expect(c.topics.length).toBeLessThanOrEqual(15);
  expect(c.topics.map(t => t.unit)).toEqual([...c.topics.map(t => t.unit)].sort((a, b) => a - b));
  expect(Math.max(...c.topics.map(t => t.unit))).toBe(c.maxUnit);
  expect(c.topics.every(t => t.hebrewTerms.length >= 2)).toBe(true);
}
expect(new Set(allTopicIds).size).toBe(allTopicIds.length);
expect(getTopic('harmonic-analysis/fourier-series-basics')!.topic.widgets).toContain('fourier-series');
expect(getCourse('circuits-linear-systems')!.topics.some(t => t.widgets.includes('rlc-resonance'))).toBe(true);
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the data from `docs/curriculum-sources.md`. Harmonic Analysis has three large units, so split each into three to four topics that keep the unit number.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: curriculum data for current courses`.

---

### Task 5: Curriculum for the rest of the degree and industry extras

**Files:**
- Create: `src/data/curriculum/mandatory.ts`, `src/data/curriculum/tracks.ts`, `src/data/curriculum/extras.ts`
- Modify: `src/lib/curriculum/index.ts`, `src/lib/curriculum/curriculum.test.ts`

**Interfaces — Consumes:** `Course`, `Topic` from Task 4. **Produces:** `COURSES` now holds every course.

- Mandatory, from the Drive list in `docs/curriculum-sources.md`: term 1 `calculus-1`, `python`, `linear-algebra`, `physics-1`; term 2 `ode`, `calculus-2`, `physics-2`, `digital-logic`; term 3 adds `physics-lab` (4–6 topics); term 4 `em-fields`, `signals-systems`, `pde`, `random-signals-noise`, `data-structures-algorithms`, `electronic-devices`; term 5 `analog-circuits`, `digital-circuits`, `control`, `wave-transmission`, `electronics-lab`. 8–12 topics each, `unit` = position in a sensible teaching order. `hebrewTerms` may be empty outside term 3.
- Tracks, `kind: 'track'`, one course per track with 4–6 teaser topics: `communications`, `signal-processing`, `control-track`, `computers`, `power`, `electro-optics`, `electromagnetics-radiation`, `devices-nanoelectronics`, `analog-ic`, `space-systems`.
- Extras, `kind: 'extra'`, 5–8 topics each: `version-control`, `datasheets`, `pcb-design`, `fpga-hdl`, `embedded-systems`, `test-equipment`, `chip-fabrication`, `ml-basics`, `power-electronics-ev`, `rf-5g`.

- [ ] **Step 1: Failing tests.** Every id above resolves; `kind` and `term` match the lists; topic counts are in range; ids are unique across all files; `COURSES.flatMap(c => c.topics).length >= 250`; every widget id is in `WIDGET_IDS`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the data. These breakdowns are the builder's reading of standard course content, as the spec's risk section states.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: curriculum data for the full degree and industry extras`.

---

### Task 6: Progress, streak and topic picker

**Files:**
- Create: `src/lib/progress/types.ts`, `src/lib/progress/streak.ts`, `src/lib/progress/service.ts`, `src/lib/curriculum/picker.ts`
- Test: `src/lib/progress/streak.test.ts`, `src/lib/progress/service.test.ts`, `src/lib/curriculum/picker.test.ts`

**Interfaces — Consumes:** `Store`, `KEYS`, time helpers, `COURSES`. **Produces:**

```ts
type Streak = { current: number; best: number; lastActive: string | null; freezeWeek: string | null }
type Settings = { currentCourseIds: string[]; markers: Record<string, number>; semesterStart: string }
type Progress = {
  completed: Record<string, { at: string }>;                     // key `${date}:${section}`
  topics: Record<string, { dropDate: string; done: boolean }>;   // every topic ever served
  streak: Streak; requestedTopicId: string | null; settings: Settings }
DEFAULT_SEMESTER_START = '2026-10-25'      // assumption, editable in settings

nextStreak(s: Streak, today: string): Streak
getProgress(store: Store): Promise<Progress>                    // defaults: the five current course ids
completeLesson(store: Store, a: { date: string; section: SectionId; today: string }): Promise<Progress>
markTopicServed(store: Store, topicId: string, dropDate: string): Promise<void>
requestTopic(store: Store, topicId: string): Promise<void>
updateSettings(store: Store, patch: Partial<Settings>): Promise<Progress>

markerFor(course: Course, settings: Settings, today: string): number
seededRng(seed: string): () => number
pickSparkTopic(a: { progress: Progress; today: string; rng: () => number }):
  { topic: Topic; course: Course; bucket: 'requested' | 'current' | 'review' | 'preview' | 'extra' }
```

Rules:
- `nextStreak`: same day, no change. Yesterday, `current + 1`. Two days ago with `freezeWeek !== weekStart(today)`, `current + 1` and `freezeWeek = weekStart(today)`. Otherwise `current = 1`. `best` is the running maximum.
- `completeLesson` runs inside `store.update`. A key already in `completed` changes nothing. Completing `spark` sets `topics[topicId].done` for the topic served on that date.
- `markerFor`: `settings.markers[course.id]` if set, else `ceil(week / 13 * course.maxUnit)` with `week = clamp(floor(daysBetween(semesterStart, today) / 7) + 1, 1, 13)`.
- `pickSparkTopic`: a valid unserved `requestedTopicId` wins. Otherwise weights `current 0.5, review 0.2, preview 0.15, extra 0.15`, renormalized over non-empty buckets. `current`: unserved topics of `currentCourseIds` with `unit <= marker`, preferring those with `unit >= marker - 2`. `review`: mandatory courses with `term` below the highest current term. `preview`: mandatory courses with a higher `term`, plus tracks. `extra`: `kind: 'extra'`. Unserved means absent from `progress.topics`. When every topic is served, the least recently served topic is returned.

- [ ] **Step 1: Failing tests.**

```ts
// streak
expect(nextStreak({ current: 3, best: 3, lastActive: '2026-11-25', freezeWeek: null }, '2026-11-26').current).toBe(4);
const frozen = nextStreak({ current: 3, best: 3, lastActive: '2026-11-24', freezeWeek: null }, '2026-11-26');
expect(frozen).toMatchObject({ current: 4, freezeWeek: '2026-11-22' });
expect(nextStreak({ ...frozen, lastActive: '2026-11-26' }, '2026-11-28').current).toBe(1);   // freeze already used
expect(nextStreak({ current: 9, best: 9, lastActive: '2026-11-20', freezeWeek: null }, '2026-11-26')).toMatchObject({ current: 1, best: 9 });
// service: Review Focus 4
await Promise.all([completeLesson(store, a), completeLesson(store, a), completeLesson(store, { ...a, section: 'wider' })]);
const p = await getProgress(store);
expect(p.streak.current).toBe(1);
expect(Object.keys(p.completed)).toHaveLength(2);
// picker
expect(markerFor(getCourse('circuits-linear-systems')!, defaults, '2026-11-26')).toBe(5);        // week 5 of 13
expect(markerFor(getCourse('harmonic-analysis')!, defaults, '2026-11-26')).toBe(2);              // ceil(5/13*3)
```

Picker tests: a requested topic returns bucket `requested`. Over 2,000 draws with `seededRng`, bucket shares land within ±0.04 of the weights. A `current` pick never has `unit > marker`. A served topic is never returned while unserved ones remain. With every current topic served, `current` gets no draws and the others renormalize.

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: progress, forgiving streak, syllabus-aware topic picker`.

---

### Task 7: AI client and budget

**Files:**
- Create: `src/lib/ai/types.ts`, `src/lib/ai/budget.ts`, `src/lib/ai/claude.ts`, `src/lib/ai/fake.ts`
- Test: `src/lib/ai/budget.test.ts`, `src/lib/ai/fake.test.ts`

**Interfaces — Consumes:** `Store`, `KEYS`, time helpers. **Produces:**

```ts
type UsageKind = 'drop' | 'factcheck' | 'ask' | 'stress-test' | 'founder-pushback'
ON_DEMAND_KINDS: UsageKind[] = ['ask', 'stress-test', 'founder-pushback']
interface Ai {
  structured<T>(req: { kind: UsageKind; system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T>;
  stream(req: { kind: UsageKind; system: string; messages: { role: 'user' | 'assistant'; content: string }[] }): ReadableStream<string>;
}
class AiRefusalError extends Error {}
createClaudeAi(store: Store, now: () => Date): Ai
createFakeAi(script: Array<unknown | Error> | ((req: { kind: UsageKind; user: string }) => unknown)): Ai & { calls: { kind: UsageKind; user: string }[] }

MODEL = 'claude-sonnet-5-5'; MONTHLY_CEILING_USD = 15; ON_DEMAND_DAILY_CAP = 30; DROP_RESERVE_USD_PER_DAY = 0.35
type TokenUsage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null }
type UsageLedger = { costUsd: number; byKind: Partial<Record<UsageKind, { calls: number; costUsd: number }>>; onDemandByDay: Record<string, number> }
costUsd(u: TokenUsage): number                      // $2 / MTok input, $10 / MTok output, $0.10 / MTok cache read
recordUsage(store: Store, date: string, kind: UsageKind, u: TokenUsage): Promise<void>
getUsage(store: Store, month: string): Promise<UsageLedger>
onDemandGate(store: Store, date: string): Promise<{ allowed: true; remainingToday: number } | { allowed: false; reason: 'daily-cap' | 'monthly-ceiling' }>
```

`onDemandGate` blocks with `monthly-ceiling` when `ledger.costUsd + daysLeftInMonth(date) * DROP_RESERVE_USD_PER_DAY >= MONTHLY_CEILING_USD`, and with `daily-cap` when `onDemandByDay[date] >= 30`.

- [ ] **Step 1: Failing tests.**

```ts
expect(costUsd({ input_tokens: 1_000_000, output_tokens: 1_000_000 })).toBeCloseTo(12);
expect(costUsd({ input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 1_000_000 })).toBeCloseTo(0.1);
// 30 'ask' records on one day -> { allowed: false, reason: 'daily-cap' }; the next day -> allowed
// ledger at $13.70 on 2026-11-26 (4 days left, reserve $1.40) -> { allowed: false, reason: 'monthly-ceiling' }
// ledger at $13.50 on the same day -> allowed
// 'drop' and 'factcheck' records never increase onDemandByDay
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement budget and fake. Then `createClaudeAi`:
  - `structured`: `client.beta.messages.parse({ model: MODEL, max_tokens: req.maxTokens ?? 16000, system, messages, output_config: { effort: 'medium', format: zodOutputFormat(schema) }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })`. If the installed SDK has no `beta.messages.parse`, use `client.beta.messages.create` with the same body and parse the text block with `schema.parse(JSON.parse(text))`.
  - Throw `AiRefusalError` on `stop_reason === 'refusal'`, and a plain `Error` on `max_tokens` or a null `parsed_output`.
  - `stream`: `client.beta.messages.stream` with the same model, effort and fallback fields, `max_tokens: 4000`, yielding text deltas.
  - Both call `recordUsage` with the response's `usage` once the response is complete.
  - Catch SDK errors most-specific first (`RateLimitError`, then `APIError`); keep the SDK's default retries.
- [ ] **Step 4:** Run `npm test` and `npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5:** Commit `feat: Claude client with usage ledger and on-demand budget gate`.

---

### Task 8: News feeds and digest

**Files:**
- Create: `src/lib/news/sources.ts`, `src/lib/news/fetch.ts`, `src/lib/news/digest.ts`, `scripts/feeds-check.ts`
- Test: `src/lib/news/fetch.test.ts`, `src/lib/news/digest.test.ts`

**Interfaces — Consumes:** `Ai`, `NewsDigest`, `Tag`. **Produces:**

```ts
type FeedItem = { id: string; title: string; url: string; source: string; publishedAt: string; summary: string }
SOURCES: { name: string; kind: 'rss' | 'hn'; url: string }[]
fetchFeedItems(now: Date, fetchImpl?: typeof fetch): Promise<FeedItem[]>
buildDigest(ai: Ai, items: FeedItem[]): Promise<NewsDigest>
```

Sources to start with: Hacker News front page (`https://hn.algolia.com/api/v1/search?tags=front_page`), arXiv `eess.SP`, `eess.SY`, `cs.AI`, `cs.AR` (`https://rss.arxiv.org/rss/<cat>`), IEEE Spectrum, MIT Technology Review, Ars Technica, Quanta Magazine, and one Israeli tech outlet.

- `fetchFeedItems`: all sources in parallel with `Promise.allSettled` and an 8-second timeout each; a failed source is skipped. Keep items from the last 24 hours, widening to 72 hours when fewer than 15 remain. Deduplicate by URL. Cap at 12 per source and 60 overall. `id` is `n1`, `n2`, … assigned after sorting newest first. `summary` is stripped of HTML and cut to 300 characters.
- `buildDigest`: throws `Error('not enough news')` when given fewer than 5 items. The model receives ids, titles, sources and summaries and returns `{ stories: { itemId, what, why, tag }[] }`. Each story's `title`, `url` and `source` are copied from the matching item. Unknown or repeated ids are dropped. Fewer than 3 survivors throws.

- [ ] **Step 1: Failing tests.** A fake `fetchImpl` serving two RSS fixtures and one HN JSON fixture: items are parsed, HTML is stripped, old items are dropped, a rejecting source does not fail the call, duplicates collapse. Digest:

```ts
const ai = createFakeAi([{ stories: [ok('n1'), ok('n2'), ok('n3'), ok('zz9'), ok('n1')] }]);
const d = await buildDigest(ai, items);
expect(d.stories.map(s => s.url)).toEqual([items[0].url, items[1].url, items[2].url]);   // unknown and repeat dropped
await expect(buildDigest(createFakeAi([{ stories: [ok('zz1'), ok('zz2')] }]), items)).rejects.toThrow();
await expect(buildDigest(ai, items.slice(0, 4))).rejects.toThrow('not enough news');
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement with `rss-parser` (`parseString` on text fetched through `fetchImpl`).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** `npx tsx scripts/feeds-check.ts` prints each source with its live item count. Remove any source that returns zero or errors, and record the final list in `docs/content-engine.md`. Expected: at least 6 sources return items.
- [ ] **Step 6:** Commit `feat: news feeds and model-picked digest`.

---

### Task 9: Lesson, founder and quest generation with fact-check

**Files:**
- Create: `src/lib/content/generate/prompts.ts`, `plot.ts`, `factcheck.ts`, `lesson.ts`, `spark.ts`, `wider.ts`, `founder.ts`, `quest.ts` (all under `src/lib/content/generate/`)
- Test: `src/lib/content/generate/plot.test.ts`, `lesson.test.ts`, `factcheck.test.ts`, `specs.test.ts`

**Interfaces — Consumes:** `Ai`, schemas, `validateLesson`, `WIDGETS`, `pickSparkTopic` result, time helpers. **Produces:**

```ts
type LessonSpec = { section: 'spark' | 'wider' | 'founder'; label: string; topicId: string | null;
                    brief: string; requireHebrew: boolean }
samplePlot(expr: string, xMin: number, xMax: number, n?: number): [number, number][]     // n = 60; throws on a bad expression
factCheck(ai: Ai, draft: LessonDraft): Promise<{ draft: LessonDraft; corrections: number }>
generateLesson(ai: Ai, spec: LessonSpec): Promise<Lesson>
sparkSpec(pick: { topic: Topic; course: Course }, coveredTitles: string[]): LessonSpec
WIDER_DOMAINS: string[]                                     // the ten domains in spec section 5.2
widerSpec(date: string, pastTitles: string[]): LessonSpec   // domain = WIDER_DOMAINS[daysBetween('2026-01-01', date) % 10]
generateFounder(ai: Ai, date: string, pastTitles: string[]): Promise<FounderItem>   // even day index: teardown; odd: problem
generateQuest(ai: Ai, recentLessonTitles: string[], existingTitles: string[]): Promise<Quest>
```

- `samplePlot` uses a restricted `mathjs` instance with `import`, `createUnit`, `evaluate`, `parse`, `simplify` and `derivative` disabled, evaluating `expr` in the variable `x`. It throws if the expression fails to compile or more than 10% of samples are not finite; non-finite samples are omitted.
- `generateLesson`: (1) `ai.structured` with `LessonDraftSchema`; (2) `validateLesson`, and for each plot card `samplePlot`, whose failure counts as a validation error; (3) on errors, one retry with the error list appended to the user message, then throw if still invalid; (4) `factCheck`; (5) re-validate the corrected draft and keep the uncorrected one if the corrections broke it; (6) fill plot `points`, clamp widget params, and return the `Lesson`.
- `factCheck`: one `ai.structured` call of kind `factcheck` returning `{ corrections: { cardIndex: number; field: string; newValue: string; reason: string }[] }`. Apply each to a string field of the indexed card; ignore out-of-range indexes and unknown fields.
- Prompts live in `prompts.ts`, written by the builder. Every lesson prompt must state: who the reader is (second-year TAU EE student), the card types and caps from Global Constraints, the widget catalog with parameter ranges, "never write URLs", and the already-covered titles to avoid. The Spark prompt adds the topic `brief` and its `hebrewTerms` with the instruction to gloss each once. The teardown prompt restricts companies to well-known hardware and deep-tech firms.
- Teardown lessons are fact-checked too. The spec names only Spark and Wider World, but its risk section calls out company stories.

- [ ] **Step 1: Failing tests.**

```ts
expect(samplePlot('sin(x)', 0, Math.PI, 3)).toEqual([[0, 0], [Math.PI / 2, 1], [Math.PI, expect.closeTo(0)]]);
expect(() => samplePlot('import("fs")', 0, 1)).toThrow();
expect(() => samplePlot('1/(x-x)', 0, 1)).toThrow();

// invalid first, valid on retry, no corrections
const ai = createFakeAi([tooFewCards, validDraft, { corrections: [] }]);
const lesson = await generateLesson(ai, spec);
expect(ai.calls.map(c => c.kind)).toEqual(['drop', 'drop', 'factcheck']);
expect(ai.calls[1].user).toContain('6–9 cards');
expect(lesson.cards.find(c => c.type === 'visual' && c.visual.kind === 'plot')!.visual.points).toHaveLength(60);

await expect(generateLesson(createFakeAi([tooFewCards, tooFewCards]), spec)).rejects.toThrow();

// a correction is applied; one that breaks validation is discarded
const fixed = await generateLesson(createFakeAi([validDraft, { corrections: [{ cardIndex: 1, field: 'text', newValue: 'Corrected.', reason: 'r' }] }]), spec);
expect(fixed.corrections).toBe(1);
const kept = await generateLesson(createFakeAi([validDraft, { corrections: [{ cardIndex: 1, field: 'text', newValue: fiftyWords, reason: 'r' }] }]), spec);
expect(kept.corrections).toBe(0);

expect(widerSpec('2026-01-01', []).label).toBe(WIDER_DOMAINS[0]);
expect(widerSpec('2026-01-11', []).label).toBe(WIDER_DOMAINS[0]);
expect(sparkSpec(pick, []).requireHebrew).toBe(true);        // topic has hebrewTerms
expect((await generateFounder(fakeFor('teardown'), '2026-01-01', [])).kind).toBe('teardown');
expect((await generateFounder(fakeFor('problem'), '2026-01-02', [])).kind).toBe('problem');
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: lesson generation with validation retry and fact-check`.

---

### Task 10: Daily drop builder, cron route and CLI

**Files:**
- Create: `src/lib/drop/build.ts`, `src/lib/drop/read.ts`, `src/lib/quests/service.ts`, `src/app/api/cron/daily/route.ts`, `scripts/generate-drop.ts`, `scripts/seed-sample.ts`
- Test: `src/lib/drop/build.test.ts`, `src/lib/drop/read.test.ts`, `src/app/api/cron/daily/route.test.ts`

**Interfaces — Consumes:** everything from Tasks 2–9. **Produces:**

```ts
// quests/service.ts — Task 16 adds the rest of this file
type QuestStatus = 'todo' | 'doing' | 'done'
type QuestState = { status: Record<string, QuestStatus>; aiQuests: Quest[] }
addAiQuest(store: Store, quest: Quest): Promise<void>        // prepends to aiQuests under KEYS.quests

buildDrop(deps: { ai: Ai; store: Store; now: Date; fetchImpl?: typeof fetch; rng?: () => number }): Promise<Drop>
getDrop(store: Store, date: string): Promise<Drop | null>
latestDrop(store: Store, today: string): Promise<Drop | null>      // today, else the newest of the previous 14 days
listDrops(store: Store): Promise<{ date: string; sparkTitle: string | null; widerTitle: string | null }[]>   // newest first
pastTitles(store: Store, section: 'spark' | 'wider' | 'founder', limit: number): Promise<string[]>
```

- `buildDrop`: `date = israelDate(now)`. Load any existing drop. Each section whose stored status is `ok` is kept; the others are built in parallel with `Promise.allSettled`, and a rejection becomes `{ status: 'failed', error: message }`. Spark: `pickSparkTopic` with `seededRng(date)` by default, then `markTopicServed`, then clear `requestedTopicId` if it was used. `quest` is generated only when `weekStart(date) === date` and none exists for that week; it is also saved with `addAiQuest`. It never calls `onDemandGate`. The drop is saved once at the end.
- Route: `GET`, `export const maxDuration = 300`. Returns 401 unless `Authorization: Bearer ${CRON_SECRET}`. Returns `{ date, statuses }`.
- `scripts/generate-drop.ts` (`npm run drop:generate`): runs `buildDrop` against `getStore()` with the real client and prints section statuses. `scripts/seed-sample.ts` (`npm run seed`): writes `sampleDrop` under today's date.

- [ ] **Step 1: Failing tests.**

```ts
// Review Focus 3: every feed rejects
const drop = await buildDrop({ ai: fakeForFullDrop(), store, now, fetchImpl: failingFetch });
expect(drop.signal).toEqual({ status: 'failed', error: 'not enough news' });
expect([drop.spark.status, drop.wider.status, drop.founder.status]).toEqual(['ok', 'ok', 'ok']);

// idempotent: a second run only rebuilds what failed
const ai2 = fakeForSignalOnly();
const again = await buildDrop({ ai: ai2, store, now, fetchImpl: workingFetch });
expect(again.signal.status).toBe('ok');
expect(again.spark).toEqual(drop.spark);
expect(ai2.calls).toHaveLength(1);

// Review Focus 5: the drop builds with the ceiling reached
await store.set(KEYS.usage('2026-11'), { costUsd: 99, byKind: {}, onDemandByDay: {} });
expect((await buildDrop(freshDeps)).spark.status).toBe('ok');

expect((await getProgress(store)).topics[sparkTopicId]).toEqual({ dropDate: date, done: false });
expect((await buildDrop(depsOn('2026-11-22'))).quest).not.toBeNull();     // a Sunday
expect((await buildDrop(depsOn('2026-11-26'))).quest).toBeNull();
expect((await GET(new Request(url))).status).toBe(401);
expect((await latestDrop(store, '2026-11-28'))!.date).toBe('2026-11-26');
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** With `ANTHROPIC_API_KEY` in `.env.local`, run `npm run drop:generate`. Expected: four sections `ok`. Read the stored drop and confirm the Spark is on a current-course topic at or before its marker and that card text respects the caps. If no key is available yet, record this step as not run and continue with `npm run seed`.
- [ ] **Step 6:** Commit `feat: daily drop builder, cron route and generate command`.

---

### Task 11: Passcode gate

**Files:**
- Create: `src/lib/auth/session.ts`, `src/lib/auth/lockout.ts`, `src/app/login/page.tsx`, `src/app/login/actions.ts`, the request-interception file Next 16 prescribes
- Test: `src/lib/auth/session.test.ts`, `src/lib/auth/lockout.test.ts`

**Interfaces — Produces:**

```ts
SESSION_COOKIE = 'eng_session'
createSessionToken(secret: string, now: Date): Promise<string>           // HS256 JWT via jose, 90-day expiry
verifySessionToken(token: string | undefined, secret: string): Promise<boolean>
checkPasscode(input: string, expected: string): boolean                 // crypto.timingSafeEqual on SHA-256 digests
isLocked(store: Store, now: Date): Promise<boolean>                      // 5 failures within 15 minutes
registerFailure(store: Store, now: Date): Promise<void>
clearFailures(store: Store): Promise<void>
requireSession(): Promise<void>      // for Server Actions and route handlers; throws when the cookie is invalid
```

The gate redirects to `/login` unless the cookie verifies. Open paths: `/login`, `/api/cron/*`, `/_next/*`, `/manifest.webmanifest`, `/sw.js`, `/icons/*`. The cookie is `httpOnly`, `secure`, `sameSite: 'lax'`. Every Server Action and non-cron route handler calls `requireSession()` itself as well.

- [ ] **Step 1: Failing tests.** A token verifies with its secret and fails with another; a token created 91 days ago fails; `undefined` fails; `checkPasscode('abc', 'abc')` is true and different lengths are false; after five `registerFailure` calls `isLocked` is true and is false again 16 minutes later.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The login action returns the same "wrong passcode" message whether locked or wrong.
- [ ] **Step 4:** Run tests, then `npm run dev`: `/` redirects to `/login`; the right passcode lands on `/`; `curl -i localhost:3000/api/cron/daily` returns 401, not a redirect. Expected: all three hold.
- [ ] **Step 5:** Commit `feat: passcode gate`.

---

### Task 12: App shell and Today

**Files:**
- Create: `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/archive/page.tsx`, `src/components/TabBar.tsx`, `src/components/SectionTile.tsx`, `src/components/StreakBadge.tsx`, `src/components/TodayView.tsx`, `src/app/actions/drop.ts`
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Test: `src/components/TodayView.test.tsx`

**Interfaces — Consumes:** `latestDrop`, `listDrops`, `getProgress`, `buildDrop`. **Produces:**

```ts
// TodayView is presentational so it can be tested without the store
<TodayView drop={Drop | null} today={string} streak={Streak} completed={string[]} />
generateNow(): Promise<void>      // server action: buildDrop for today, then revalidate '/'
```

Design tokens in `globals.css`: background `#0B0F1A`, surface `#141A2A`, text `#F5F7FA`; section accents Spark `#FFD60A`, Wider World `#A78BFA`, Signal `#22D3EE`, Founder `#FB923C`, Level Up `#34D399`. Headings in Space Grotesk, body in Inter, both through `next/font`. Cards have 24px radius. Layout is a 430px-max centered column with a fixed four-tab bar (Today, Map, Quests, Ideas) and safe-area padding. On a wide screen the column stays centered.

Today follows the sketch in spec section 5.1: date and streak; a large Spark tile with course label, title, minutes and card count; a two-by-two grid for Wider World, Signal, Founder and Level Up; a link to Archive. A completed section shows a check. A `failed` section shows "Unavailable today" and is not a link.

- [ ] **Step 1: Failing tests.**

```tsx
render(<TodayView drop={sampleDrop} today="2026-11-26" streak={s} completed={['2026-11-26:spark']} />);
expect(screen.getByRole('link', { name: /fourier/i })).toHaveAttribute('href', '/lesson/2026-11-26/spark');
expect(screen.getByText('12 days')).toBeInTheDocument();
// failed section
render(<TodayView drop={{ ...sampleDrop, signal: { status: 'failed', error: 'x' } }} … />);
expect(screen.getByText('Unavailable today')).toBeInTheDocument();
// Review Focus 1: stale and missing drops
render(<TodayView drop={sampleDrop} today="2026-11-27" … />);
expect(screen.getByText(/today's drop isn't ready/i)).toBeInTheDocument();
expect(screen.getByRole('button', { name: /generate now/i })).toBeInTheDocument();
render(<TodayView drop={null} today="2026-11-27" … />);
expect(screen.getByRole('button', { name: /generate now/i })).toBeInTheDocument();
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests. Then `npm run seed && npm run dev` and open `/` at 390×844. Expected: matches the sketch, no horizontal scroll, tab bar clear of the home indicator.
- [ ] **Step 5:** Commit `feat: app shell and Today screen`. Start `docs/app-ui.md`.

---

### Task 13: Card player and lesson page

**Files:**
- Create: `src/app/(app)/lesson/[date]/[section]/page.tsx`, `src/components/cards/CardPlayer.tsx`, `src/components/cards/CardView.tsx`, `src/components/cards/QuizCard.tsx`, `src/components/cards/Formula.tsx`, `src/components/visuals/{Plot,Blocks,Compare,Stat,Timeline}.tsx`, `src/components/visuals/VisualView.tsx`, `src/app/actions/lessons.ts`
- Test: `src/components/cards/CardPlayer.test.tsx`, `src/components/cards/Formula.test.tsx`

**Interfaces — Consumes:** `Lesson`, `Card`, `deeperUrl`, `completeLesson`, `requireSession`. **Produces:**

```ts
<CardPlayer lesson={Lesson} date={string} onComplete={() => Promise<void>} onFlag={(cardIndex: number) => Promise<void>} />
<VisualView visual={Visual} />           // renders 'widget' through WidgetHost from Task 14; until then a placeholder
completeLessonAction(date: string, section: SectionId): Promise<void>
flagCardAction(date: string, section: SectionId, cardIndex: number): Promise<void>    // appends to KEYS.flags
```

- One card per screen. Tap the right third or swipe left for next, the left third or swipe right for back, arrow keys on desktop. Segmented progress bar on top. `motion` spring between cards.
- A quiz card blocks "next" until answered, then shows correct or incorrect and the explanation.
- The last card shows "Done"; pressing it calls `onComplete` once and shows a short celebration with the new streak.
- A small "AI-written" label and a flag button sit on every card.
- `Formula` renders KaTeX with `throwOnError: false` and falls back to the raw string in a `<code>` element if rendering throws.
- `Plot` draws `points` as an SVG polyline with axis labels. `Blocks` lays nodes left to right with arrows. The others are simple layouts.

- [ ] **Step 1: Failing tests.**

```tsx
render(<CardPlayer lesson={lesson} date="2026-11-26" onComplete={onComplete} onFlag={onFlag} />);
await user.keyboard('{ArrowRight}');                                   // hook -> idea
expect(screen.getByText(lesson.cards[1].title)).toBeInTheDocument();
// advance to the quiz
await user.keyboard('{ArrowRight}');
expect(screen.getByText(quiz.question)).toBeInTheDocument();           // blocked until answered
await user.click(screen.getByRole('button', { name: quiz.options[quiz.answerIndex] }));
expect(screen.getByText(quiz.explanation)).toBeInTheDocument();
// advance to the last card
await user.click(screen.getByRole('button', { name: /done/i }));
await user.click(screen.getByRole('button', { name: /done/i }));
expect(onComplete).toHaveBeenCalledTimes(1);
expect(screen.getByRole('link', { name: lesson.cards.at(-1).links[0].label })).toHaveAttribute('href', expect.stringContaining('youtube.com/results'));

// Review Focus 2
render(<Formula tex={'\\frac{1}{'} />);
expect(screen.getByText('\\frac{1}{')).toBeInTheDocument();
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The page returns `notFound()` for an unknown date, a section that is not a lesson, or a failed section. A founder teardown is served at `/lesson/<date>/founder`.
- [ ] **Step 4:** Run tests. Then in the browser at 390×844, play the seeded Spark end to end. Expected: swipe and tap both work, the formula renders, Today shows the check and a streak of 1.
- [ ] **Step 5:** Commit `feat: swipeable card player`.

---

### Task 14: Interactive widgets

**Files:**
- Create: `src/lib/widgets/math.ts`, `src/components/widgets/WidgetHost.tsx`, one component per widget in `src/components/widgets/` named after its id in PascalCase, `src/components/widgets/Slider.tsx`
- Modify: `src/components/visuals/VisualView.tsx`
- Test: `src/lib/widgets/math.test.ts`, `src/components/widgets/WidgetHost.test.tsx`

**Interfaces — Consumes:** `WIDGETS`, `clampParams`, `Plot`. **Produces:**

```ts
<WidgetHost widgetId={WidgetId} params={{ name: string; value: number }[]} />
// math.ts
rcCutoffHz(rOhm: number, cUf: number): number
rcGainDb(fHz: number, rOhm: number, cUf: number): number
rlcResonanceHz(lMh: number, cUf: number): number
rlcQ(rOhm: number, lMh: number, cUf: number): number                    // series RLC
fourierPartial(wave: 0 | 1 | 2, harmonics: number, t: number): number   // period 2π, amplitude 1
binomialPmf(n: number, p: number, k: number): number
normalPdf(x: number, mean: number, sd: number): number
poissonPmf(lambda: number, k: number): number
boxWavefunction(n: number, widthNm: number, xNm: number): number
boxEnergyEv(n: number, widthNm: number): number                         // electron
aliasHz(signalHz: number, sampleHz: number): number
rectConvolution(widthA: number, widthB: number, t: number): number
complexPower(re: number, im: number, power: number): { re: number; im: number }
```

Each widget shows a live plot or drawing, one slider per parameter from its `ParamSpec`, and one readout line (for example "Cutoff: 159 Hz"). Sliders are at least 44px tall. `WidgetHost` starts from `clampParams` and renders "This widget isn't available" for an unknown id.

- [ ] **Step 1: Failing tests.**

```ts
expect(rcCutoffHz(1000, 1)).toBeCloseTo(159.155, 2);
expect(rcGainDb(rcCutoffHz(1000, 1), 1000, 1)).toBeCloseTo(-3.01, 1);
expect(rlcResonanceHz(10, 1)).toBeCloseTo(1591.55, 1);
expect(rlcQ(50, 10, 1)).toBeCloseTo(2, 5);
expect(fourierPartial(0, 1, Math.PI / 2)).toBeCloseTo(4 / Math.PI, 5);
expect(sum(range(0, 21).map(k => binomialPmf(20, 0.5, k)))).toBeCloseTo(1, 9);
expect(normalPdf(0, 0, 1)).toBeCloseTo(0.39894, 4);
expect(boxEnergyEv(1, 1)).toBeCloseTo(0.376, 2);
expect(integrate(x => boxWavefunction(2, 1, x) ** 2, 0, 1)).toBeCloseTo(1, 3);
expect(aliasHz(7, 8)).toBeCloseTo(1);
expect(aliasHz(3, 8)).toBeCloseTo(3);
expect(rectConvolution(1, 1, 0)).toBeCloseTo(1);
expect(rectConvolution(1, 1, 1)).toBeCloseTo(0);
expect(complexPower(0, 1, 2)).toEqual({ re: expect.closeTo(-1), im: expect.closeTo(0) });
```

`WidgetHost`: rendering `rc-filter` with `r_ohm: 1000` shows "159 Hz"; moving the slider changes the readout; an unknown id shows the fallback.

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the math, then the eight components.
- [ ] **Step 4:** Run tests. In the browser, open the seeded Spark's widget card and drag each slider with touch emulation. Expected: the plot follows without lag and the page does not scroll while dragging.
- [ ] **Step 5:** Commit `feat: eight interactive widgets`.

---

### Task 15: Signal, Founder Mode and Ask

**Files:**
- Create: `src/app/(app)/signal/[date]/page.tsx`, `src/app/(app)/founder/[date]/page.tsx`, `src/components/StoryCard.tsx`, `src/components/FounderProblem.tsx`, `src/components/AskBox.tsx`, `src/app/api/ask/route.ts`, `src/app/actions/founder.ts`, `src/lib/ideas/service.ts`
- Modify: `src/components/cards/CardPlayer.tsx` (mount `AskBox` on the last card)
- Test: `src/app/api/ask/route.test.ts`, `src/lib/ideas/service.test.ts`, `src/components/AskBox.test.tsx`

**Interfaces — Consumes:** `Ai`, `onDemandGate`, `getDrop`, `completeLesson`, `requireSession`. **Produces:**

```ts
type Idea = { id: string; title: string; body: string; createdAt: string; source: 'manual' | 'founder';
              feedback: { at: string; text: string }[] }
listIdeas(store: Store): Promise<Idea[]>                    // newest first
addIdea(store: Store, a: { title: string; body: string; source: Idea['source']; now: Date }): Promise<Idea>
updateIdea(store: Store, id: string, patch: { title?: string; body?: string }): Promise<Idea>
deleteIdea(store: Store, id: string): Promise<void>
addFeedback(store: Store, id: string, text: string, now: Date): Promise<Idea>

// POST /api/ask  body { date: string; section: 'spark' | 'wider' | 'founder'; question: string;
//                       history: { role: 'user' | 'assistant'; content: string }[] }
//   200 text/plain stream | 429 { reason: 'daily-cap' | 'monthly-ceiling' } | 404 unknown lesson | 400 empty or >500-char question
submitFounderAnswer(date: string, answer: string): Promise<{ ok: true; pushback: string } | { ok: false; reason: 'daily-cap' | 'monthly-ceiling' }>
```

- Signal page: five story cards with tag chip, title, `what`, `why` and an external link to `url` with `rel="noopener noreferrer"`. Opening the page completes the section.
- Founder page: `teardown` links to `/lesson/<date>/founder`. `problem` shows scenario and question, a text box, and after submit the pushback; it then saves an idea with `source: 'founder'` and that pushback as feedback, and completes the section.
- Ask: the system prompt holds the lesson JSON and tells the model to answer in at most 120 words for a second-year EE student. `history` is cut to the last six messages. `AskBox` streams the answer and shows "N left today", or the pause reason in plain words: "You've used today's 30 questions" or "Paused until next month to stay under your $15 limit".

- [ ] **Step 1: Failing tests.** With 30 on-demand records today, `POST /api/ask` returns 429 with `{ reason: 'daily-cap' }` and makes no model call; with a fake stream it returns 200 and the body equals the chunks joined; an unknown date gives 404; a 501-character question gives 400. Ideas: add, list order, update, delete, feedback append, and 10 concurrent `addIdea` calls keep all 10. `AskBox` renders the monthly-ceiling message when the fetch returns that 429.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests. With a key, ask one real question on the seeded Spark in the browser. Expected: text streams in and the counter drops by one. Without a key, record as not run.
- [ ] **Step 5:** Commit `feat: news page, founder mode and lesson follow-up questions`.

---

### Task 16: Map, Quests, Ideas and Settings

**Files:**
- Create: `src/app/(app)/map/page.tsx`, `src/components/MapView.tsx`, `src/app/(app)/quests/page.tsx`, `src/components/QuestList.tsx`, `src/data/quests.ts`, `src/app/(app)/ideas/page.tsx`, `src/components/IdeaEditor.tsx`, `src/app/(app)/settings/page.tsx`, `src/app/actions/{map,quests,ideas,settings}.ts`
- Modify: `src/lib/quests/service.ts`
- Test: `src/lib/quests/service.test.ts`, `src/components/MapView.test.tsx`, `src/data/quests.test.ts`

**Interfaces — Consumes:** `COURSES`, progress service, `Quest`, `QuestState`, `QuestStatus` and `addAiQuest` from Task 10, ideas service, `Ai`, `onDemandGate`, `getUsage`, `generateNow`. **Produces:**

```ts
SEED_QUESTS: Quest[]                                         // at least 20, source 'seed', ids `seed/<slug>`
listQuests(store: Store): Promise<(Quest & { status: QuestStatus })[]>   // AI quests first, newest first
setQuestStatus(store: Store, id: string, status: QuestStatus): Promise<void>
resumeBullets(store: Store): Promise<string[]>               // resumeBullet of every done quest
stressTestIdea(id: string): Promise<{ ok: true; text: string } | { ok: false; reason: 'daily-cap' | 'monthly-ceiling' }>
<MapView courses={Course[]} topics={Progress['topics']} currentCourseIds={string[]} onRequest={(topicId: string) => void} />
```

- **Map:** courses grouped under headings "This semester", "Year 1", "Coming up", "Tracks", "Industry skills". Each course is a cluster of topic dots: lit when `done`, half-lit when served but not done, dim otherwise. Tapping a lit dot opens `/lesson/<dropDate>/spark`. Tapping a dim dot opens a sheet with the title and "Teach me this tomorrow", which calls `requestTopic`. Each cluster shows `done / total`.
- **Quests:** seed quests cover every item in spec section 5.5. Three filters by status, tap to cycle status, and a "Resume lines" panel with a copy button.
- **Ideas:** list, create, edit, delete, and a "Stress-test" button that asks for pushback on customer, why now and hardest part in at most 150 words, then stores it as feedback.
- **Settings:** tick current courses (mandatory courses only); a slider per current course from 1 to `maxUnit`, labelled "I'm about here: unit N" and prefilled from `markerFor`; semester start date; this month's spend against $15 and today's on-demand count; "Generate today's drop"; "Log out".

- [ ] **Step 1: Failing tests.**

```ts
expect(SEED_QUESTS.length).toBeGreaterThanOrEqual(20);
expect(SEED_QUESTS.every(q => q.steps.length >= 2 && q.resumeBullet.length > 20)).toBe(true);
for (const word of ['Git', 'LTspice', 'KiCad', 'FPGA', 'MATLAB', 'Linux', 'GitHub']) expect(JSON.stringify(SEED_QUESTS)).toContain(word);
await setQuestStatus(store, 'seed/git-basics', 'done');
expect(await resumeBullets(store)).toEqual([SEED_QUESTS.find(q => q.id === 'seed/git-basics')!.resumeBullet]);
await addAiQuest(store, aiQuest);
expect((await listQuests(store))[0].id).toBe(aiQuest.id);
```

`MapView`: a done topic renders a link to its lesson; clicking a dim topic then "Teach me this tomorrow" calls `onRequest` with its id; the cluster shows "1 / 12".

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests. In the browser: request a topic from the Map, run `npm run drop:generate` on a fresh date (or check `getProgress().requestedTopicId` without a key), and confirm it is honored. Move a marker and confirm it persists after reload.
- [ ] **Step 5:** Commit `feat: curriculum map, quests, ideas notebook and settings`.

---

### Task 17: Installable app, offline and morning notification

**Files:**
- Create: `src/app/manifest.ts`, `public/icons/*`, `public/sw.js`, `src/components/RegisterServiceWorker.tsx`, `src/components/InstallHint.tsx`, `src/lib/push/service.ts`, `src/app/actions/push.ts`
- Modify: `src/app/(app)/layout.tsx`, `src/app/(app)/settings/page.tsx`, `src/lib/drop/build.ts`
- Test: `src/lib/push/service.test.ts`

**Interfaces — Produces:**

```ts
type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } }
saveSubscription(store: Store, sub: PushSub): Promise<void>      // deduplicated by endpoint
notifyDropReady(store: Store, drop: Drop, send?: (sub: PushSub, payload: string) => Promise<void>): Promise<number>   // returns how many were sent
```

- Manifest: name "Engineeration", `display: 'standalone'`, theme and background `#0B0F1A`, icons at 192 and 512 plus a maskable 512.
- `sw.js`: precache nothing. Network-first with cache fallback for same-origin GET navigations and for `/_next/static/*`. Never cache `/api/*` or `/login`. Handle `push` (show the notification) and `notificationclick` (focus or open `/`).
- `InstallHint`: on iOS Safari outside standalone mode, a dismissible one-line "Add to Home Screen" hint.
- Settings gains "Morning notification": requests permission, subscribes with `VAPID_PUBLIC_KEY`, and calls `saveSubscription`.
- `notifyDropReady` payload: title "Today's drop is ready", body the Spark title. A send failing with status 404 or 410 removes that subscription. `buildDrop` calls it once, only when it built Spark in that run, and never lets a failure reject the drop.

- [ ] **Step 1: Failing tests.** Two subscriptions, the second's `send` rejecting with `{ statusCode: 410 }`: returns `1` and the store keeps only the first. Saving the same endpoint twice keeps one. A `send` that rejects with 500 keeps the subscription. `buildDrop` still resolves when `notifyDropReady` throws.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, following the PWA guide in `node_modules/next/dist/docs/`.
- [ ] **Step 4:** Run tests. In Chrome: install the app, load Today and the Spark, switch DevTools to offline, reload. Expected: both still render. This task may ship after Task 18 if notifications block; the manifest and service worker may not.
- [ ] **Step 5:** Commit `feat: installable app with offline drop and morning notification`.

---

### Task 18: Cloud store, schedule and deploy

**Files:**
- Create: `src/lib/store/redis-store.ts`, the Vercel project config file, `docs/deploy.md`
- Modify: `src/lib/store/index.ts`, `src/lib/store/store.contract.test.ts`, `docs/main.md`

**Interfaces — Consumes:** `Store`. **Produces:** `RedisStore implements Store`; `getStore()` returns it when the store's environment variables are present.

- [ ] **Step 1:** Load the `vercel:marketplace`, `vercel:vercel-storage` and `vercel:vercel-schedules` skills and follow them. Run `npm i -g vercel@latest` first; the installed CLI is 54.21.1.
- [ ] **Step 2: Failing test.** Run the Task 2 contract suite against `RedisStore` with an in-memory fake of the client (`get`, `set`, `keys`/`scan`, and whatever `update` uses). Expected: FAIL, class missing.
- [ ] **Step 3:** Implement `RedisStore` on a Redis-compatible store provisioned through the Vercel Marketplace. Keys are prefixed `eng:`. `update` must be atomic across function instances (a Lua script or optimistic `WATCH`, not an in-process chain).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** `vercel link`, provision the store, and set `ANTHROPIC_API_KEY`, `APP_PASSCODE`, `SESSION_SECRET`, `CRON_SECRET` and the three `VAPID_*` variables for production. Itai supplies the API key and chooses the passcode.
- [ ] **Step 6:** Add two daily schedules calling `/api/cron/daily` at 05:00 and 05:20 `Asia/Jerusalem`. The second run only rebuilds failed sections, because `buildDrop` is idempotent.
- [ ] **Step 7:** Deploy to production. Trigger the cron route once by hand with the bearer secret. Expected: 200 with four `ok` statuses, and the drop readable on the phone after logging in.
- [ ] **Step 8:** On the phone: add to home screen, play the Spark, ask one question, enable the notification. Check the Settings spend figure against the Anthropic console. Record the real cost of one drop in `docs/deploy.md`, and correct `DROP_RESERVE_USD_PER_DAY` if it is off by more than 30%.
- [ ] **Step 9:** Itai sets a $15 monthly spend limit in the Anthropic console.
- [ ] **Step 10:** Commit `feat: cloud store, daily schedule and deployment`. Final update of `docs/main.md`.
