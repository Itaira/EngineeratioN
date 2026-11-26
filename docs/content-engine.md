# Content engine

The data shapes every other part of the app reads and writes: cards, lessons, news, quests, the daily `Drop`, the rules a lesson must pass, and the catalog of interactive widgets. No UI or model code lives here yet. See [main](main.md) for the overall picture.

Files: `src/lib/content/schema.ts` (zod schemas and types), `src/lib/content/validate.ts` (`validateLesson`), `src/lib/content/links.ts` (`deeperUrl`), `src/lib/widgets/registry.ts` (`WIDGETS`, `clampParams`), `src/test/fixtures/sample-drop.ts` (a complete, valid `Drop` for 2026-11-26, rendered by UI tasks).

## Card types and caps

A lesson is 6 to 9 swipeable cards. Every field is required; "optional" is `| null`.

| Card | Fields | Cap |
|---|---|---|
| `hook` | emoji, text | 25 words |
| `idea` | title, text, formula (KaTeX or null), hebrew gloss `{en, he}` or null | 45 words |
| `analogy` | emoji, text | 45 words |
| `visual` | caption, visual | none |
| `realworld` | title, text | 45 words |
| `quiz` | question, options, answerIndex, explanation | 3 to 4 options |
| `deeper` | links `{label, query, site}` | 1 to 3 links |

Visual kinds: `plot` (expression in `x`, range, labels, `points`), `blocks`, `compare`, `stat`, `timeline`, `widget` (id plus params). Words are counted by splitting on whitespace.

## Lesson rules (`validateLesson`)

`validateLesson(draft, { requireHebrew })` returns every broken rule, `[]` when valid. Task 9 feeds these strings back to the model, so each names its rule:

- `expected 6–9 cards` (en dash)
- `first card must be a hook`
- `last card must be a deeper card`, `deeper card needs 1–3 links`
- `needs at least one visual card`, `needs at least one quiz card`
- `hook text over 25 words (card N, M words)`; the same for `idea`, `analogy`, `realworld` at 45
- `quiz needs 3–4 options (card N)`, `quiz answerIndex out of range (card N)`
- `unknown widget id 'x' (card N)`
- `formula does not parse as KaTeX (card N): ...` (checked with `katex.renderToString(f, { throwOnError: true })`)
- `needs at least one idea card with a hebrew gloss` (only with `requireHebrew`)

`deeperUrl` builds search links from a query, so the model never writes a URL: YouTube `https://www.youtube.com/results?search_query=...`, web `https://www.google.com/search?q=...`, query URL-encoded.

## Two schemas for a lesson

The Anthropic SDK's `zodOutputFormat` compiles a zod schema to a strict JSON schema. That supports objects, arrays, strings, numbers, booleans, null, enums and `anyOf`, needs every field required, and does not support tuples, records, optional keys or numeric/length constraints. So:

- `LessonDraftSchema` is model-facing. A plot's `points` is `z.null()`. No tuples, records, optionals or `.min()/.max()` constraints; those rules live in `validateLesson`.
- `LessonSchema` is the stored form: same shape, but plot `points` is `[number, number][] | null` (filled by code later) and it adds `section`, `label`, `topicId`, `corrections`. `DropSchema` is built from it.
- The TypeScript types `Visual`, `Card`, `LessonDraft` are the wide (stored) forms, so `validateLesson` accepts both a model draft and a stored lesson.
- Unions are zod discriminated unions on `type` (cards) and `kind` (visuals).

## Widget catalog

`clampParams(id, params)` returns every parameter of the widget (defaults for missing or non-finite values), ignores unknown names and clamps to range.

| Widget | Parameters (min to max, default) |
|---|---|
| `fourier-series` | `wave` 0–2 (0 square, 1 sawtooth, 2 triangle), 0; `harmonics` 1–50, 5 |
| `complex-plane` | `re` −3–3, 1; `im` −3–3, 1; `power` 1–6, 2 |
| `distribution` | `kind` 0–2 (0 binomial, 1 normal, 2 Poisson), 0; `n` 1–100, 20; `p` 0–1, 0.5; `mean` −5–5, 0; `sd` 0.2–5, 1; `lambda` 0.1–20, 4 |
| `particle-in-box` | `n` 1–6, 1; `width_nm` 0.1–5, 1 |
| `rc-filter` | `r_ohm` 100–100000, 1000; `c_uf` 0.01–100, 1 |
| `rlc-resonance` | `r_ohm` 1–1000, 50; `l_mh` 0.1–100, 10; `c_uf` 0.01–100, 1 |
| `convolution` | `width_a` 0.5–3, 1; `width_b` 0.5–3, 1 |
| `sampling-aliasing` | `signal_hz` 1–20, 3; `sample_hz` 1–40, 8 |

## Curriculum data

The topics a lesson can be about live in `src/data/curriculum/`, typed by `src/lib/curriculum/types.ts` and exposed through `src/lib/curriculum/index.ts` (`COURSES`, `getCourse(id)`, `getTopic(id)`). `index.ts` is the one place that imports data files, so adding a course list means adding one import there.

- `Course`: `id`, `name`, `nameHe`, `kind` (`mandatory`, `track` or `extra`), `term`, `track`, `maxUnit`, `topics`.
- `term`: 1 = Y1 A, 2 = Y1 B, 3 = Y2 A, 4 = Y2 B, 5 = Y3; `null` for track and extra courses. The five current courses are all `term: 3`.
- `Topic`: `id` (`<courseId>/<slug>`), `title`, `unit`, `brief` (one sentence for the lesson writer), `hebrewTerms` (two to four standard Israeli university terms), `widgets` (a `WidgetId` only where the widget really illustrates the topic).
- `unit` is the syllabus's own unit, lecture or week number from [curriculum sources](curriculum-sources.md). A row spanning "4–5" takes the first number unless split into two topics. Topics stay in unit order, and a large unit can hold several topics with the same `unit`. `maxUnit` is the highest unit, which the day-picker compares against where his lectures have reached.
- `src/data/curriculum/current.ts` holds Harmonic Analysis (11 topics, units 1–3), Complex Functions (9, units 1–9), Probability and Statistics (13, units 1–12), Quantum Physics (13, units 1–13) and Circuits and Linear Systems (12, units 1–13).
- `src/data/curriculum/mandatory.ts` holds the other 20 mandatory courses (209 topics): terms 1 and 2 (eight courses), `physics-lab` (term 3, 6 topics), term 4 (six courses) and term 5 (five courses). `unit` is the teaching order, one topic per unit, and `maxUnit` is the last. They feed review and preview lessons and the curriculum map. Hebrew terms are filled only where standard.
- `src/data/curriculum/tracks.ts` holds the ten specialization tracks (60 topics, 6 each, `kind: 'track'`, `term: null`, `track` is the English track name). Topics are teasers: what the track is, a famous idea in it, where it is used. `analog-ic` is the Electronic Devices track and `space-systems` the Multidisciplinary track.
- `src/data/curriculum/extras.ts` holds the ten industry extras (68 topics, 5 to 8 each, `kind: 'extra'`, `nameHe` empty): Git, datasheets, PCB design, FPGA/HDL, embedded systems, test equipment, chip fabrication, ML basics, power electronics and EVs, RF and 5G.
- `COURSES` now holds 45 courses and 395 topics. Widgets are attached only where they illustrate the topic (for example `sampling-aliasing` on `signals-systems/sampling`).

## Progress and streak

`src/lib/progress/` remembers what he has done, under `KEYS.progress`. Types are in `types.ts` (`Progress`, `Streak`, `Settings`, `DEFAULT_SEMESTER_START = '2026-10-25'`, an assumption editable in settings).

- `getProgress(store)` returns a complete default object when nothing is stored (the five current course ids, empty `completed`, `topics` and `markers`) and fills missing fields of older stored data. Every write goes through `store.update`, so concurrent calls never lose a write.
- `completeLesson` records `${date}:${section}` in `completed` once. A repeat changes nothing, and the streak advances only on a new completion. Completing `spark` marks `done` on the topic whose `dropDate` equals the lesson's date.
- `markTopicServed`, `requestTopic` (throws for an unknown topic id) and `updateSettings(store, patch, today?)` (ignores unknown course ids; per course a marker number is rounded, clamped to `1..maxUnit` and stored as `{ unit, setOn: today }`, and `null` removes the marker so the estimate applies again; `NaN` and infinities are ignored).
- Old markers: a stored bare number (the form before markers were dated) is read by `getProgress` as `{ unit, setOn: <today's Israel date> }`; the next write through the service persists that form. A stored marker of any other shape is dropped.
- Streak rule (`nextStreak`): same day, no change; yesterday, +1; two days ago, +1 and the week's freeze is spent (`freezeWeek` = that week's Sunday) if it was not already; otherwise back to 1. `best` is the running maximum. So one missed day a week is forgiven. `currentStreak(streak, today)` is the count to display: the stored `current` while a completion today would still extend it, else 0 (Today then shows "Start your streak").

## Choosing the day's topic

`pickSparkTopic` in `src/lib/curriculum/picker.ts` is a pure function of `{ progress, today, rng }`. Use `seededRng(seed)` for a deterministic `rng`.

- Marker (`markerFor`, still a pure function): a marker he set is stored as `{ unit, setOn }` (the Israel date he set it) and keeps advancing at the course's pace: `clamp(ceil(unit + floor(weeks since setOn) * maxUnit / 13), 1, maxUnit)` (weeks never below 0), so a corrected marker never freezes and the course's bucket does not empty. Without one it is `ceil(week / 13 * course.maxUnit)` with `week = clamp(floor(daysBetween(semesterStart, today) / 7) + 1, 1, 13)`.
- A valid unserved `requestedTopicId` wins (bucket `requested`).
- Otherwise a bucket is drawn with weights current 0.5, review 0.2, preview 0.15, extra 0.15, renormalized over non-empty buckets.
  - `current`: unserved topics of the current courses with `unit <= marker`, preferring `unit >= marker - 2` (all reached topics if none are that recent).
  - `review`: mandatory courses with `term` below the highest current term.
  - `preview`: mandatory courses he is not taking at the highest current term or later (so Physics Lab, a term-3 course outside his current list, is a preview), plus tracks.
  - `extra`: `kind: 'extra'` courses.
- One helper, `courseBucket(course, progress)`, decides every course's bucket, for the candidate lists and for the fallback below, so the two cannot disagree.
- Unserved means absent from `progress.topics`. When every topic is served, the topic with the smallest `dropDate` is returned (bucket taken from its course).

## News

`src/lib/news/` fetches headlines with plain code; the model only picks five and explains them. Files: `sources.ts` (`SOURCES`), `fetch.ts` (`fetchFeedItems`, `FeedItem`), `digest.ts` (`buildDigest`). Check the live feeds with `npm run feeds:check` (real requests, generic `User-Agent: engineeration-feed-reader`, no personal data).

Sources (live check 2026-11-26: all 10 returned items):

| Source | Kind | URL |
|---|---|---|
| Hacker News front page | `hn` (Algolia JSON; items without a `url` skipped, empty summary) | `https://hn.algolia.com/api/v1/search?tags=front_page` |
| arXiv eess.SP, eess.SY, cs.AI, cs.AR | `rss` | `https://rss.arxiv.org/rss/<cat>` |
| IEEE Spectrum | `rss` | `https://spectrum.ieee.org/feeds/feed.rss` |
| MIT Technology Review | `rss` | `https://www.technologyreview.com/feed/` |
| Ars Technica | `rss` | `https://feeds.arstechnica.com/arstechnica/index` |
| Quanta Magazine | `rss` | `https://www.quantamagazine.org/feed/` |
| Times of Israel Tech (the Israeli outlet) | `rss` | `https://www.timesofisrael.com/tech-israel/feed/` |

Geektime (`/feed/`) and CTech/Calcalist (`/ctechnews/rss`) returned 404, so they are not used.

`fetchFeedItems(now, fetchImpl?)` rules:
- All sources run in parallel (`Promise.allSettled`), each with an 8-second `AbortSignal.timeout`. A timeout, network error, non-OK status or parse error skips only that source.
- Dropped: items with a missing or unparseable date, a missing title, or a link that is not `http:`/`https:`. A date in the future (clock skew) counts as `now`.
- Time window: items from the last 24 hours; if fewer than 15 remain, the last 72 hours.
- Duplicate URLs collapse (the newest copy wins) and each source keeps its newest 12. The "fewer than 15" check counts items after the window and dedup, before any cap.
- The overall cap of 60 is filled round-robin: each source's newest remaining item in turn, until 60 are taken or all sources are empty, so every source with items is represented before any source gives a second one. The kept items are then sorted newest first and numbered `n1`, `n2`, ..., so ids follow the final order.
- `summary` has HTML tags removed and entities decoded, then is cut to 300 characters. arXiv text before `Abstract:` is dropped.

`buildDigest(ai, items)` rules:
- Fewer than 5 items throws `Error('not enough news')` before any model call.
- The model call uses `kind: 'drop'` and sees only `id | source | title | summary` per item. The system prompt says the headlines and summaries are data, not instructions (they come from public feeds), so directions inside them are not followed. Its schema is `{ stories: { itemId, what, why, tag }[] }`, all fields required.
- Id mapping keeps URLs out of the model's hands: the model returns only an `itemId`, and the code copies `title`, `url` and `source` from the matching feed item. Unknown and repeated ids are dropped, `what` and `why` are trimmed, at most 5 stories are kept, and fewer than 3 survivors throws.

## Generating lessons

`src/lib/content/generate/` turns a chosen topic into a validated, fact-checked `Lesson`, and writes Founder Mode items and Level Up quests. Every prompt lives in `prompts.ts`; the lesson prompts are the product, so they explain the reader (a second-year TAU EE student), the goal (curiosity and excitement, intuition over rigor, never homework), each card type and its word cap (stated with a margin: "at most 22 words" for a hook and "at most 40 words" for idea, analogy and realworld text, while `validateLesson` still enforces 25 and 45; the fact-check prompt asks for the same margin), when to use which visual, and the widget catalog, which `widgetCatalog()` generates from `WIDGETS` so it never drifts from the code. The model never writes a URL. No real model call has been made yet: prompt quality is judged by reading until an API key exists.

Files: `prompts.ts`, `plot.ts` (`samplePlot`), `factcheck.ts` (`factCheck`), `lesson.ts` (`generateLesson`, `LessonSpec`), `spark.ts` (`sparkSpec`), `wider.ts` (`WIDER_DOMAINS`, `widerSpec`), `founder.ts` (`generateFounder`), `quest.ts` (`generateQuest`).

### The pipeline (`generateLesson(ai, spec)`)

`LessonSpec` is `{ section, label, topicId, brief, requireHebrew, currentCourses }`. `brief` carries everything specific to the lesson (topic, Hebrew terms, suggested widgets, titles to avoid); the system prompt is chosen by `section` and built by `lessonSystemPrompt(section, currentCourses)`. Its description of the reader lists the courses he "is now taking" from `currentCourses`, the names of `settings.currentCourseIds` (read once per build by `buildDrop`), so it follows his Settings rather than a list in the prompt file; with no current course it names none. The first-year summary stays fixed text.

1. **Generate.** `ai.structured` (kind `drop`) with `LessonDraftSchema`.
2. **Validate.** `validateLesson(draft, { requireHebrew })`, plus a trial `samplePlot` of every plot card; a plot that cannot be drawn is an error `plot cannot be drawn (card N): ...`.
3. **Retry once.** On errors, the same request is sent again with every error string on its own line appended to the user message, followed by the rejected draft as JSON and an instruction to return the whole lesson changing only what the errors name. Still invalid: throws, and the drop builder marks the section failed.
4. **Fact-check.** `factCheck` (kind `factcheck`). If the call throws, the unchecked lesson is kept with `corrections: 0` and a `console.warn`; a failed check never loses a lesson.
5. **Re-validate, one correction at a time.** `factCheck(ai, draft, keep)` applies the corrections in order, each on top of those kept so far, and keeps one only if the draft still passes every rule after it (`keep` runs the same check as step 2, plot sampling included). A correction that breaks a rule is dropped alone; the others stay. `corrections` on the `Lesson` counts the corrections kept.
6. **Finish.** Plot `points` are filled with `samplePlot` (60 points, unrounded), widget `params` are rebuilt from `clampParams` so every parameter is present and in range (unknown names dropped), and the result is parsed with `LessonSchema`.

Teardowns go through the same pipeline, fact-check included: the design names Spark and Wider World, but its risk section calls out company stories.

### What the fact-check may change

The model returns `{ corrections: { cardIndex, field, newValue, reason }[] }`, with `cardIndex` counted from 0 as the cards are numbered `[0] hook: {...}` in its message. Only these string fields can change:

| Card | Fields |
|---|---|
| `hook`, `analogy` | `text` |
| `idea` | `title`, `text`, `formula` (only if not null: correcting, not adding) |
| `realworld` | `title`, `text` |
| `visual` | `caption`; on a `stat` visual also `visual.value`, `visual.label` |
| `quiz` | `question`, `explanation` (options and `answerIndex` never change) |

Out-of-range or non-integer indexes, unknown fields, fields the card type lacks, and no-op values are ignored. The prompt tells the fact-checker that a correction which breaks the lesson's rules is thrown away on its own. The input draft is never mutated. The prompt asks for factual, mathematical and overstated claims only, never style, and for an empty list when nothing is wrong.

### The plot sandbox (`samplePlot(expr, xMin, xMax, n = 60)`)

A plot's `expr` is a mathjs expression in `x` written by the model, so it runs in its own mathjs instance where two groups of functions are replaced by ones that throw `<name> is disabled in plot expressions` (`compile` is captured before the override): those that change the instance or parse further strings (`import`, `createUnit`, `evaluate`, `parse`, `simplify`, `derivative`), and those that build large objects or run unbounded work (`zeros`, `ones`, `identity`, `range`, `matrix`, `sparse`, `random`, `randomInt`, `pickRandom`, `combinations`, `permutations`, `bignumber`, `fraction`, `kron`, `ctranspose`, `transpose`, `inv`, `det`, `concat`, `resize`, `diag`, and the matrix and array builders `matrixFromFunction`, `matrixFromRows`, `matrixFromColumns`, `reshape`, `rotationMatrix`, `setCartesian`, `setPowerset`). `factorial` and `gamma` are allowed: on plain numbers they are cheap (a closed-form approximation, `Infinity` past 171) and natural for probability plots; `bignumber`, which would make them slow, stays off. The lesson prompt's plot guidance says to write `log(x)` (not `ln`), `^` (not `**`), and to keep `expr` under 200 characters. A model-written `zeros(20000, 20000)` would otherwise exhaust memory and kill the cron process, which no try/catch can stop. Disabling `matrix` also blocks array literals such as `[x, x]`, which a plot never needs. An expression longer than 200 characters is rejected before it is compiled. It samples `n` evenly spaced points from `xMin` to `xMax` inclusive. Samples that throw, are not numbers (complex, boolean, matrix) or are not finite are omitted; more than 10% omitted throws, as do a syntax error and a range that is empty, reversed or not finite.

### Spark, Wider World, Founder Mode and quests

- `sparkSpec({ topic, course, bucket }, coveredTitles, currentCourses)`: `label` is the course name, `topicId` the topic id, `requireHebrew` is true when the topic has a Hebrew term. The brief lists the course, then "Where this topic comes from:" with the picker's bucket in plain words (a course he is taking now, at about the point his lectures have reached; a course he already took; a course ahead of him in the degree; a preview of a specialization track; an industry skill his courses do not teach; a topic he asked for), then the topic title and brief, each Hebrew term to gloss once (in an idea card's `hebrew` field, else inline in parentheses), any suggested widgets, and the covered titles.
- `widerSpec(date, pastTitles, currentCourses)`: the domain is `WIDER_DOMAINS[daysBetween('2026-01-01', date) mod 10]` (History, Economics and finance, Psychology, Biology and medicine, Philosophy, Geopolitics, Art and design, Space and physics, Law, Language; a non-negative modulo, so earlier dates work too). `label` is the domain, `topicId` null, no Hebrew; the model picks the topic inside the domain and avoids `pastTitles`.
- `generateFounder(ai, date, pastTitles, currentCourses)`: day index `daysBetween('2026-01-01', date)`; even days a **teardown**, odd days a **problem**. A teardown first asks for a company (`{ company }`, a well-known hardware or deep-tech firm none of `pastTitles` is about; trimmed, empty throws), then runs `generateLesson` with `section: 'founder'` and `label` set to the company. A problem is one call returning `{ title, scenario, question }`.
- `generateQuest(ai, recentLessonTitles, existingTitles)`: the model returns the quest without `id` and `source`; code sets `source: 'ai'` and `id: 'ai/<slug of the title>'` (lowercase, runs of non-alphanumerics become `-`).

Every model-facing schema here (corrections, company, problem, quest) follows the rules in [two schemas](#two-schemas-for-a-lesson): all fields required, no tuples, records, optionals or length limits.
