# App UI

The signed-in screens and the visual language every later screen inherits. The owner's one demand on the look: it must not be a boring, text-heavy app; opening it should feel like a treat. So: bold display type, generous spacing, each section owning a colour (a glow, a lit edge, a big emoji badge), subtle entrance and press motion, and no white-box-with-text cards. See [main](main.md) for the overall picture and section 5.1 of the [design](superpowers/specs/2026-11-26-engineeration-design.md) for the Today sketch.

## Routes

| Route | File | What it is |
|---|---|---|
| `/` | `src/app/(app)/page.tsx` | Today. `dynamic = 'force-dynamic'`, `maxDuration = 300` (the "Generate now" action runs under it). |
| `/archive` | `src/app/(app)/archive/page.tsx` | Past drops, newest first: date, Spark title, Wider World title; each row opens that day's view, `/archive/<date>`. Empty state when there are none. |
| `/archive/<date>` | `src/app/(app)/archive/[date]/page.tsx` | One past day: "Past drop", the date, and that drop's tiles (`DropTiles` from `TodayView`, with checks for finished sections; a failed section reads "Unavailable today" and is not a link). No streak, no generate or repair controls. A back link to `/archive`. `notFound()` for a date that is not a real `YYYY-MM-DD` or has no stored drop. |
| `/lesson/<date>/<spark\|wider\|founder>` | `src/app/(app)/lesson/[date]/[section]/page.tsx` | The card player for that day's lesson. See [Lessons and the card player](#lessons-and-the-card-player). |
| `/signal/<date>` | `src/app/(app)/signal/[date]/page.tsx` | That day's five news stories. See [Signal](#signal). |
| `/founder/<date>` | `src/app/(app)/founder/[date]/page.tsx` | A company teardown link or a problem with a text box and pushback. See [Founder Mode](#founder-mode). |
| `/map` | `src/app/(app)/map/page.tsx` | The degree as clusters of topic stars. See [Map](#map). |
| `/quests` | `src/app/(app)/quests/page.tsx` | Skill and resume quests with statuses and the resume lines. See [Quests](#quests). |
| `/ideas` | `src/app/(app)/ideas/page.tsx` | The founder notebook with stress-test. See [Ideas](#ideas). |
| `/settings` | `src/app/(app)/settings/page.tsx` | Courses, lecture markers, semester start, spend, today's drop, log out. `maxDuration = 300`. See [Settings](#settings). |
| `/api/ask` | `src/app/api/ask/route.ts` | Streams the answer to a lesson question. See [Ask about this](#ask-about-this). |
| `/dev/widgets` | `src/app/(app)/dev/widgets/page.tsx` | Development only: all eight interactive widgets with default parameters, for a visual check. `notFound()` when `NODE_ENV === 'production'` (the build prerenders it as a 404). See [Widgets](#widgets). |
| `/login` | `src/app/login/` | Passcode screen ([auth](auth.md#the-login-screen)): a phone-style number pad for an all-digit passcode, a text field otherwise. Outside the `(app)` group, so no tab bar; same tokens. |

Every route Today links to now exists.

`src/app/(app)/error.tsx` (client) is the error boundary for every signed-in screen: a Founder-orange tile, "Something went wrong", a line saying the drops and progress are safe, **Try again** (calls the `retry` prop, which re-fetches and re-renders the segment) and a "Back to Today" link; it logs the error with `console.error` and never shows its message. `src/app/(app)/loading.tsx` is a light skeleton in Today's shape (a hero tile and a two-by-two grid of pulsing tiles in the section colours, no pulse under reduced motion) inside a `role="status"` "Loading" region, shown while a signed-in screen streams in. Both follow the bundled Next 16 docs (`error.js` takes `error` and `retry`; `loading.js` takes no props). Tested in `src/app/(app)/error.test.tsx`; not seen in a browser.

`src/app/(app)/layout.tsx` is the shell for every signed-in page: a centred column at most 430px wide with a 16px gutter, top padding clear of the notch (`env(safe-area-inset-top)`), bottom padding clear of the tab bar plus the home indicator, wrapped in `MotionProvider`. The root layout (`src/app/layout.tsx`) loads the fonts, sets the title and description, and the viewport (`viewportFit: 'cover'`, dark colour scheme, theme colour `#0B0F1A`).

## Design tokens (`src/app/globals.css`)

> **Variation B (Keynote) replaces this section's look**: true black, Geist and Geist Mono, light as the only colour. See [Variation B: Keynote](design-system.md). The table below describes the base design.

Tailwind 4 theme variables, so each is also a utility (`bg-surface`, `text-spark`, `rounded-card`, `font-display`, ...).

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#0B0F1A` | Page background (with two faint corner glows, Spark yellow and Wider violet). |
| `--color-surface` | `#141A2A` | Card surface. |
| `--color-ink` | `#F5F7FA` | Text. Muted text is `text-ink/60` or `/70`. |
| `--color-spark` | `#FFD60A` | Spark, the Today tab, primary buttons. |
| `--color-wider` | `#A78BFA` | Wider World, the Map tab. |
| `--color-signal` | `#22D3EE` | Signal. |
| `--color-founder` | `#FB923C` | Founder, the streak flame, the Ideas tab. |
| `--color-levelup` | `#34D399` | Level Up, the Quests tab. |
| `--color-right` | `#34D399` | A correct quiz answer. |
| `--color-wrong` | `#FB7185` | A wrong quiz answer, the "couldn't save" line. |
| `--radius-card` | `24px` | Every card (`rounded-card`). |
| `--font-display` | Space Grotesk (`next/font`) | Headings, titles, buttons. |
| `--font-sans` | Inter (`next/font`) | Body. |

Accent classes read a per-element `--accent` variable (set with `accentStyle(colour)` from `src/components/sections.ts`):

- `.tile`: the section card. Surface with a radial glow of the accent from the top-right corner, a faint accent ring, a brighter top edge and a coloured drop shadow. `.tile-off` greys it out for a failed section.
- `.accent-text`, `.accent-badge` (tinted square behind a big emoji), `.accent-solid` (filled accent with a glow, for the play button, checks and primary buttons), `.chip` (tinted pill).
- `.tile-field`: the real-world lesson card's variant of `.tile` (glow from the bottom-left and a faint blueprint grid).
- `press` (a Tailwind `@utility`): press feedback for buttons and links, `scale(0.97)` while held, nothing under reduced motion. New controls use it instead of `active:scale-*`.
- `.rise`: CSS entrance (fade up 18px, 520ms), staggered by an inline `animation-delay`. It is CSS, not `motion`, so tiles are visible even before or without hydration; `backwards` fill so it never holds a transform that would fight the press animation.
- `.wave-drift`: the Spark tile's drifting sine wave.
- `.range`: a widget slider's native range input restyled: a 6px track filled in the accent up to the thumb (the inline `--fill` percentage), a 26px accent thumb with a dark ring and a glow that grows while held (no transition under reduced motion), and a focus ring on the thumb. Webkit and Firefox pseudo-elements sit in separate rules, since one unknown pseudo-element drops a whole selector list.

Motion rules: `motion` does the press (`whileTap` scale 0.97) and hover lift on tiles; CSS `active:scale-*` does the smaller controls. `MotionProvider` sets `MotionConfig reducedMotion="user"`, and `@media (prefers-reduced-motion: reduce)` turns off `.rise` and `.wave-drift` (plus `motion-reduce:` utilities on spinners and transitions). Touch targets are at least 44px.

## Components (`src/components/`)

- `sections.ts`: `SECTIONS` (name, emoji, accent for `spark`, `wider`, `signal`, `founder`, `levelup`) and `accentStyle`. Plain data, so server and client code can import it.
- `TodayView.tsx`: the Today screen, presentational. Props `drop`, `today`, `streak`, `completed` (progress keys `${date}:${section}`), `generate` (the Server Action, passed in) and `meanwhile` (the newest earlier Spark, or null). It also exports `DropTiles`, the tiles of one drop, which the archive day view reuses. It imports nothing from the store or the server (only types), so tests render it directly.
- `SectionTile.tsx` (client): one section card, hero (Spark) or grid. `href: null` renders "Unavailable today" and no link. `done` adds a check (`aria-label="Done"`).
- `StreakBadge.tsx`: the flame pill. `streakText`: `N days`, `1 day`, or "Start your streak" at 0.
- `GenerateNowButton.tsx` (client): `useActionState` around the passed action; disabled with a spinner and "Building your drop…" while pending; shows the returned message in a `role="status"` line. `label` sets the idle text ("Generate now" by default, "Try again" on the repair card).
- `pause-messages.ts`: `PAUSE_MESSAGES`, the one wording for `daily-cap`, `monthly-ceiling` and `no-api-key` that `AskBox`, `FounderProblem` and `IdeaEditor` share.
- `TabBar.tsx` (client): fixed four tabs (Today, Map, Quests, Ideas), blurred dark bar, bottom padding `env(safe-area-inset-bottom)`. Active tab in its accent with a top marker and `aria-current="page"`; Today stays active on every screen it opens (Signal, Founder, archive, settings). Hidden on `/lesson/*`, which plays full screen.
- `MotionProvider.tsx` (client): the `MotionConfig` wrapper.

## What Today shows

1. Streak pill (`currentStreak(progress.streak, today)`, so a streak already lost reads "Start your streak" instead of a dead number) and a gear link to `/settings`.
2. "Today" and the date (`shortDay`, e.g. `Thu 26 Nov`).
3. If the latest drop is not today's (or there is none): a "Today's drop isn't ready yet" card with **Generate now**. An older drop is still shown below it under "From <date>", with its own links and checks.
   If today's drop is there but at least one of its four sections failed (even all four): a compact "Some of today's drop didn't build" card with **Try again**, the same `GenerateNowButton` (same locked build, pending state, disabled while running and the same messages) with a different label. When Spark is the failed section, the card also links the newest earlier Spark lesson that built ("Meanwhile: <title>", `/lesson/<date>/spark`), read by the page with `latestSparkBefore(store, today)` (`src/lib/drop/read.ts`); with none stored, no link.
4. Spark hero tile: course label, title, `N min · N cards`, play button.
5. Two-by-two grid: Wider World (domain label, title), Signal (`N stories`, up to three distinct tags), Founder ("Company teardown: <company>" or "Today's problem: <title>"), Level Up (this week's quest title, else "Your quests"; always links to `/quests`).
6. "Past drops" link to `/archive`.

A completed section shows a check. A `failed` section shows "Unavailable today" and is not a link.

## How pages read the store

Server pages call `getStore()` and the readers, then pass plain props: Today reads `latestDrop(store, israelDate())` and `getProgress(store)` in parallel; Archive reads `listDrops(store)`; an archive day reads `getDrop(store, date)` and `getProgress(store)`. Pages are `force-dynamic`, so every request reads the store (no prerendered copy). The proxy gates the pages; Server Actions still call `requireSession()` themselves ([auth](auth.md)).

## Generate now

`generateNow()` in `src/app/actions/drop.ts` returns `{ message } | null`:

1. `await requireSession()` first.
2. No `ANTHROPIC_API_KEY`: returns `{ message: "No API key is set yet" }` (no throw, no build).
3. Otherwise builds today's drop through `buildDropLocked` (`src/lib/drop/build-lock.ts`), the same locked entry point the cron route and `npm run drop:generate` use, so none of the three can start a build of a date another is already building. The lock is the store key `building:<date>` holding the start time in ms, taken atomically with `store.update`. A lock younger than 6 minutes (`BUILD_LOCK_STALE_MS`) means a build is in flight: nothing is started and the action returns "Already building today's drop…". An older one is treated as left over from a build that died and is taken over. The key is cleared when the build ends, also on failure, but only if it still holds this run's timestamp (a newer takeover is left alone). See [daily drop](daily-drop.md#one-build-at-a-time) for what the other two callers do when the lock is held.
4. Once today's drop has had its 4 build runs (the retry limit, the scheduled runs included; see [daily drop](daily-drop.md#one-build-at-a-time)) nothing is built and it returns "Today's drop has been retried the maximum number of times. It will try again tomorrow."
5. A thrown build becomes `{ message: "Couldn't build the drop: …" }`.
6. `revalidatePath('/')` in every case after the session and key checks, so the page re-renders with whatever is stored.

## Lessons and the card player

### Route

`/lesson/<date>/<section>` (`force-dynamic`) reads `getDrop(store, date)` and plays one lesson: `spark` and `wider` play that section's lesson, `founder` plays a company teardown's lesson. It calls `notFound()` for a date that is not a real `YYYY-MM-DD` (`isDateString` in `src/lib/time.ts`), a section other than those three, a day with no stored drop, a `failed` section, and a founder `problem` (Task 15's `/founder/<date>` shows those). It passes `completeLessonAction` and `flagCardAction` to `CardPlayer` bound to the date and section.

The page lives in the `(app)` group (so the passcode gate and `MotionProvider` apply) but is immersive: `TabBar` renders nothing on `/lesson/*`, and the player is a fixed full-viewport layer (`100dvh`, safe-area padding top and bottom, the same 430px column) in the lesson's section accent. A close button (top right, the start of a Hebrew line, `aria-label="סגירת השיעור"`) links to `/`.

### Navigation

The cards run **right to left**, as in Hebrew apps: the next card waits on the left (see [the card flow](design-system.md#the-card-flow)).

- One card on screen at a time (`<section aria-roledescription="כרטיס" aria-label="כרטיס N מתוך M">`), with the progress rail (`role="progressbar"`, filling from the right) above the pill and an `01/08` counter (an LTR island) at the top left, and a bottom bar with Back (`הקודם`, on the right) and Next (`הבא`; `סיימתי` on the last card).
- Tap the **left** third of a card for next, the **right** third for back (`tapStep`); the middle third does nothing. Taps on controls (`a`, `button`, inputs, labels, `[role="slider"]`, `[data-no-swipe]`) never turn the card.
- Swipe: the card follows the finger horizontally (motion `drag="x"`, started through drag controls only from a non-control target, so sliders and buttons never drag the card). A drag **to the right** (finger moving left to right) of 80px, or a flick of at least 24px at 500px/s, goes forward; to the left goes back (`swipeStep`); otherwise it springs back. A blocked direction (first card, unanswered quiz) is stiff. The card has `touch-action: pan-y`, so vertical scrolling inside a tall card still works; each card scrolls on its own with `overscroll-behavior: contain`.
- Arrow keys on desktop: **Left goes forward, Right goes back** (`keyStep`), ignored while typing in a field or on a slider (where the arrows move the LTR slider) and with modifier keys.
- A lesson stored in English (before the app went Hebrew) plays with `dir="ltr" lang="en"` on its card area (`lessonIsHebrew`), inside the Hebrew controls.
- Cards change with a `motion` spring (going forward the new card slides in from the left). Under reduced motion `MotionConfig` drops the slide and keeps a short fade. A card sliding out is `inert` and `aria-hidden`.
- A quiz holds Next (and swipe, tap and the arrow key) until it is answered. Quiz answers live in the player, so going back to a quiz shows it answered.

### How each card renders (`src/components/cards/CardView.tsx`)

Every card is a full-height `.tile` with scrolling content and a footer strip: "נכתב ב-AI" at the start (right), the flag control (`דיווח`) at the end. Text blocks carry `dir="auto"` and go through `Bidi` (`src/components/cards/Bidi.tsx`), which isolates the minority script: in Hebrew text each Latin run ("C++", "sigrok PulseView") is a `<bdi dir="ltr">`; in a stored English lesson each Hebrew run ("impedance (עכבה)") is a `<bdi lang="he">`. Every interface string is in `src/i18n/he.ts`.

| Card | Rendering |
|---|---|
| Hook | Centred: the emoji large in a round accent badge, the text big in the display font. |
| Idea | "הרעיון" kicker, title, the gloss: in a Hebrew lesson the Hebrew term (left out when it is the title) and its English name as an LTR island; in a stored English lesson `English term:` then the Hebrew in a `dir="rtl" lang="he"` span, the text, then the formula on its own line in a dark box via `Formula`. A formula wider than the card scrolls sideways inside its box (`data-no-swipe`). |
| Analogy | "Think of it like" kicker, the emoji in a square badge, the text in the display font. |
| Visual | "See it" kicker, `VisualView`, the caption under it. |
| Real world | `.tile-field` background (blueprint grid, glow from the bottom-left), an "In the real world" chip, title, and the text with an accent rule on its left, anchored to the bottom of the card. Deliberately unlike an idea card. |
| Quiz | `QuizCard`: the question, one full-width button per option named exactly by its text (the A/B/C badge is `aria-hidden`). Answering locks every option (`disabled`), marks the chosen and correct ones (`data-state` `correct`, `wrong`, `other`; green check, red cross), and shows "Correct!" or "Not quite" plus the explanation in a `role="status"` region. |
| Go deeper | "Keep pulling the thread" and one large button per link: `href` from `deeperUrl`, `target="_blank"`, `rel="noopener noreferrer"`, accessible name exactly the label, "YouTube search"/"Web search, opens in a new tab" as its description. |

`Formula` (`src/components/cards/Formula.tsx`) renders KaTeX (`throwOnError: false`, display mode, `trust` off, so model-written TeX cannot inject links or HTML) and imports KaTeX's CSS. TeX KaTeX cannot parse (it would otherwise print a red error span) or a KaTeX exception falls back to the raw string in a `<code>` element.

Visuals (`src/components/visuals/`), all in the section accent:

- `VisualView`: the switch over `Visual.kind`. The `widget` case renders `WidgetHost` with the visual's `widgetId` and `params` (see [Widgets](#widgets)).
- `Plot`: an SVG (`viewBox` 320×200, scales to the card width, `role="img"`), the polyline in the accent with a soft glow, light left and bottom axes, dashed zero lines when zero is in range, min and max tick labels on both axes, the x label under it and the y label rotated on the left. Optional `xMin/xMax/yMin/yMax` fix the ranges (widgets will want a steady y axis); the curve is clipped to the plot area. `points` null, empty or with fewer than two finite points shows a quiet "Plot unavailable" box.
- `Blocks`: nodes left to right with arrows between neighbours (the edge label under the arrow); more than four nodes run top to bottom instead, since they cannot fit across a phone. Edges between non-neighbours are listed under the diagram.
- `Compare`: two columns, the right tinted in the accent, a "vs" badge above the gap.
- `Stat`: one big number with a glow and its label.
- `Timeline`: events top to bottom on a line with accent dots.

### Completion

The last card's Done calls `onComplete` once: a ref guards it, so a double press or a re-render cannot call it twice, and the button is disabled (spinner while saving, check when done). If it throws, a "Couldn't save" alert shows and Done can be pressed again. On success a celebration rises in above the bottom bar (`role="status"`, "Lesson done"): a popping 🎉, the new streak as "N-day streak" when the action returns one, a line of encouragement picked by date, and "Back to Today". The card stays on screen, so the go-deeper links still work after finishing.

`completeLessonAction(date, section)` (`src/app/actions/lessons.ts`): `requireSession()` first, then checks the date is real and the section is a `SectionId`, calls `completeLesson` (idempotent), `revalidatePath('/')`, and returns `{ streak }`, the streak as it stands today (`currentStreak`). The brief's interface said `Promise<void>`; returning the streak is what lets the celebration show it, and `CardPlayer`'s `onComplete` accepts either. Its re-render response is the lesson page itself; the player keeps its state.

### Flagging

One tap on the footer's flag button calls `onFlag(cardIndex)` and swaps the button for a "Thanks, flagged" chip; about two seconds later it settles to a quiet "Flagged". No dialog. If the call fails the button returns as "Couldn't flag. Retry". `flagCardAction(date, section, cardIndex)`: `requireSession()` first, rejects a date that is not a real `YYYY-MM-DD`, an unknown section, or an index that is not a non-negative integer, then appends `{ date, section, cardIndex, at }` (`at` an ISO time) to `KEYS.flags` through `store.update`, ignoring a repeat of the same date, section and card. Nothing reads the flags in the app yet.

## Signal

`/signal/<date>` (`force-dynamic`) reads the drop and renders one `StoryCard` per story in the Signal accent (cyan): a tag chip, a large title, the `what` line, a "Why it matters" panel with the `why` line, and an external "Read at <source>" link (`target="_blank"`, `rel="noopener noreferrer"`, shown only for http(s) URLs). A bad date, a missing drop or a failed Signal section is a 404.

Opening the page completes the `signal` section, but not on the server: the page mounts `CompleteOnOpen` (client), whose effect calls `completeLessonAction(date, 'signal')` once. A prefetch only renders on the server, so it never marks the section done. The call is idempotent.

## Founder Mode

`/founder/<date>` (`force-dynamic`, Founder orange). A `teardown` shows the company, the lesson title and a "Start the teardown" link to `/lesson/<date>/founder`. A `problem` renders `FounderProblem` (client): a bold scenario, the question in a highlighted panel, a text box (up to 1,000 characters, with a counter) and "Get pushback".

Submitting calls the `submitFounderAnswer(date, answer)` Server Action (`src/app/actions/founder.ts`): session, validation (a real date, a trimmed non-empty answer of at most 1,000 characters), the day's problem must exist, then a server-side guard: if the `founder` section for that date is already complete it calls no model and saves nothing, and returns the stored pushback (the first feedback on the newest founder idea with that problem's title) or `{ ok: false, reason: 'already-answered' }` if he deleted that idea ("You already answered this one. Your answer and its pushback are in Ideas."). Otherwise the on-demand gate, an API key check, then one `ai.structured` call of kind `founder-pushback` returning `{ pushback }` (prompt in `src/lib/ask/founder.ts`: at most 120 words, challenge the weakest assumption, ask who the customer is and what is hardest, end with one question). Only after the model answers does it save an idea (title = the problem's title, body = his answer, `source: 'founder'`, the pushback as first feedback; `src/lib/ideas/service.ts`) and complete the `founder` section. It returns `{ ok: true, pushback }` or `{ ok: false, reason }` with `daily-cap`, `monthly-ceiling`, `no-api-key` or `error` (the model call failed: nothing is saved and he can retry). After success the page shows the pushback and a link to `/ideas`. If the section is already complete the form is replaced by "You already answered this one" and the same link, so a reload cannot save a duplicate.

## Ask about this

The last card of a lesson shows a collapsed "Ask about this" button (`AskBox`, mounted by `CardPlayer` when its `ask` prop is given; the lesson page passes `{ section, gate }`, where `gate` comes from `onDemandGate` at render time). Pressed, it opens a panel with a text field (500 characters), an "N left today" chip (the server's count, decremented locally after each answer), and the conversation so far, which lives in component state only. The wrapper is `data-no-swipe`, and the player's arrow-key handler ignores anything inside `[data-no-swipe]`, so typing and its buttons never turn the card.

`POST /api/ask` body `{ date, section: 'spark'|'wider'|'founder', question, history }`. Checks in order: session (401 JSON), body shape (400: real date, trimmed non-empty question of at most 500 characters, at most 20 history items with role `user`/`assistant` and content of at most 2,000 characters), lesson exists (404; for `founder` it is the teardown's lesson, a problem has none), on-demand gate (429 `{ reason: 'daily-cap' | 'monthly-ceiling' }`), `ANTHROPIC_API_KEY` set (503 `{ reason: 'no-api-key' }`), then a `text/plain` stream. History is cut to the last six messages (leading assistant turns dropped so the conversation opens with the user). The system prompt (`src/lib/ask/ask.ts`) describes the reader, asks for at most 120 words in plain text with one concrete example, says to flag out-of-lesson questions and still answer, embeds the lesson as JSON (without plot `points`: each plot keeps its `expr`, range and labels), and says the lesson and question are data, not instructions. The route gets its model from `getAi(store)` in `src/lib/ai/server.ts`, which tests replace.

`AskBox` messages (the first three from `PAUSE_MESSAGES`): "You've used today's 30 questions", "Paused to stay under your $15 monthly limit", "No API key is set yet" (503), and "Couldn't get an answer. Try again in a moment." for anything else (the typed question is kept).

## Map

`/map` (`force-dynamic`) reads `getProgress` and renders `MapView` (client, presentational: props `courses`, `topics`, `currentCourseIds`, `requestedTopicId`, `onRequest`). The page sends each course's id, names, kind, term and topic ids, titles and units only (`MapCourse`), not the briefs and glossaries.

- **Header** (Wider violet): "Your degree", "Map", the big "N of 395 topics lit", how many more are started, a sky of 395 tiny stars (one per topic, in its group's colour, glowing when lit; decoration, `aria-hidden`), and a legend.
- **Groups** (`mapGroups`): "This semester" (the current courses, Spark yellow), "Year 1" (mandatory courses below the highest current term, violet), "Coming up" (mandatory courses not current at that term or later, so Physics Lab lands here; cyan), "Tracks" (orange), "Industry skills" (green). Each group is a tile button (`aria-expanded`) with its emoji, course count, "N of M lit" and a bar; the first group with courses starts open, the rest open on tap. Collapsed groups render no clusters, which keeps a phone screen short.
- **Clusters**: one `.tile` `<section aria-label=course name>` per course with the Hebrew name, a `done / total` chip, and the topics in teaching order as a 6-column grid. Each topic is a 44px tap cell with a 28px star (`.map-star-*` in `globals.css`), joined to the next one in its row by a thin line that glows when both ends are lit. CSS only, no per-star animation library. Decision: stars are tapped directly (44px cells, 28px stars) rather than opening a sheet per cluster, because the map is meant to be touched star by star.
- **Star states**: lit (done; glowing accent) and half-lit (served, not done; half filled) are links to `/lesson/<dropDate>/spark`; requested (the stored or just-made request; dashed ring that pulses, static under reduced motion) and dim (faint ring) are buttons. Every star's accessible name is the title plus its state ("lit", "started", "requested for your next Spark", "not lit yet"), and `data-state` holds the state.
- **Sheet**: a dim or requested star opens a bottom sheet (`role="dialog"`, `aria-modal`, closes on its Close button, the backdrop or Escape, focus returns to the star) with the course, "Unit N · topic i of M", the title and **Teach me this tomorrow**. If another topic is already requested it says this replaces it. After the request: "Requested. It will be your next Spark." (`role="status"`) and the star turns requested. A failure shows "Couldn't request it. Try again." and keeps the button.

`requestTopicAction(topicId)` (`src/app/actions/map.ts`): `requireSession()`, the topic must exist and must never have been served (the picker skips a served topic, so such a request would never be honoured), then `requestTopic` and `revalidatePath('/map')`. The next drop build picks it first (`pickSparkTopic`'s `requested` bucket) and clears the request.

## Quests

`/quests` (`force-dynamic`) renders `QuestList` (client) with `listQuests(store)` and `setQuestStatusAction`, in Level Up green.

- `src/data/quests.ts`: `SEED_QUESTS`, 25 quests (`seed/<slug>`) covering design section 5.5: tools (Git, Python with NumPy and Matplotlib, LTspice, KiCad, Verilog on an FPGA board and a UART, MATLAB or Octave, Linux, Arduino, STM32, ESP32, bench instruments, datasheets, LaTeX), mini-projects (audio spectrum analyser, op-amp preamp, line follower with PID, Monte Carlo channel), competitions (a student hackathon, a student competition team, online programming contests), portfolio (GitHub portfolio, a project write-up) and career (getting ready for a student position, tutoring first-years). Each has 2 to 5 steps and a CV-style resume line (past-tense verb, what, with what) that claims nothing the quest does not make true: the hackathon line names no team size, and the student-position line is "Prepared a CV and interview material for student engineering positions" (no skills it cannot vouch for). Competitions and programmes are generic on purpose.
- `src/lib/quests/service.ts`: `listQuests` (AI quests newest first, then seed quests in file order, each with its status, default `todo`), `setQuestStatus` (throws "invalid status" or "quest not found"; through `store.update`), `resumeBullets` (done quests' lines in list order), `QUEST_STATUSES`.
- Screen: a header with "N of M done" and a bar; the **Resume lines** panel (the done quests' lines, **Copy all** writes them as "• line" rows to the clipboard and shows "Copied", or a "Couldn't copy" line; an invitation when empty); three filters (To do, Doing, Done, each with a count; starts on To do); one card per quest with its category chip ("Made for you" for AI quests), title, "Show the steps (N)" (reveals why, numbered steps and "On your CV: …") and a status pill. Tapping the pill moves it on (to do → doing → done → to do), optimistic, put back with "Couldn't save that. Try again." on failure. A quest whose status changes stays in the current filter until the filter changes. Finishing one pops the card (`.quest-pop`, off under reduced motion), shows a "Quest done! Its line is in your resume." toast above the tab bar, and adds its line to the panel at once.

`setQuestStatusAction(id, status)` (`src/app/actions/quests.ts`): `requireSession()`, a string id of at most 200 characters, one of the three statuses, then `setQuestStatus` (unknown id throws) and `revalidatePath('/quests')`.

## Ideas

`/ideas` (`force-dynamic`) renders `IdeaEditor` (client) with `listIdeas(store)` and the four actions, in Founder orange.

- A header with the count, a **New idea** button that opens a form (Title up to 120 characters, "A few lines" up to 4,000; **Save idea** is disabled until the title has a non-space character).
- One card per idea, newest first: "From Founder Mode" or "Idea" chip, the date, title, body, then its feedback beneath it in order ("Pushback · <date>" panels), then **Stress-test**, **Edit** (in place, Save and Cancel) and **Delete**. Delete needs a second tap on the same button, which turns red and reads "Tap again to delete" for four seconds; no browser dialog.
- Each change action returns the stored list, which the editor shows; a server re-render with a new list replaces it too.

Actions (`src/app/actions/ideas.ts`), each `requireSession()` first: `createIdeaAction(title, body)`, `updateIdeaAction(id, title, body)`, `deleteIdeaAction(id)` (titles trimmed, non-empty, at most 120; bodies trimmed, at most 4,000; ids strings of at most 100) and `stressTestIdea(id)`: the idea must exist, then `onDemandGate`, then the API key check, then one `ai.structured` call of kind `stress-test` returning `{ text }` (prompt in `src/lib/ask/stress-test.ts`: at most 150 words, plain text, direct and constructive, who the customer is and who pays, why now, the hardest part, ending with the one thing to test first; the idea is sent as JSON data, not instructions). On success the trimmed text is saved with `addFeedback` and returned as `{ ok: true, text }`; it returns `{ ok: false, reason }` with `daily-cap`, `monthly-ceiling`, `no-api-key`, or `error` (the call threw or answered empty: nothing saved). The ideas service now refuses a title that is empty after trimming ("title is required") on add and update.

## Settings

Every label below is shown in Hebrew (`he.settings` in `src/i18n/he.ts`); course and topic names are `nameHe` and `titleHe`. The English in this section names the controls for reference.

`/settings` (`force-dynamic`, `maxDuration = 300` for the drop build) is reached from Today's gear and has a back link to `/`; Today's tab stays highlighted. It reads progress, this month's usage and today's drop in parallel and renders `SettingsView` (client). Every panel saves on its own **Save** button, then shows "Saved" (`role="status"`) or "Couldn't save. Try again." (`role="alert"`).

- **My courses**: a tick list of the 25 mandatory courses grouped by term ("Year 1 · Semester A" … "Year 3"), the current ones ticked. `saveCoursesAction(ids)`: an array of mandatory course ids (tracks and extras are refused), duplicates dropped.
- **Where I am**: one `Slider` (the widget slider) per current course from 1 to `maxUnit`, reading "I'm about here: unit N", prefilled from `markerFor`, with the title of each topic at that unit under it. Each course says where its value comes from: an "Estimated" chip, or "Set by you on <day>" (`markerSetOn`, the stored `setOn`) with a **Use estimate** button that saves `{ [course]: null }` at once. A marker he set keeps advancing with the course from that day ([content engine](content-engine.md#choosing-the-days-topic)). Save sends only the sliders he moved, so the others keep their source. `saveMarkersAction(markers)`: each key a current course, each value a whole unit within its range (stored with today's date) or `null` (back to the estimate); anything else throws and saves nothing. The panel remounts when the course list or a marker's origin changes, so it shows the server's values after a save.
- **Semester start**: a date input. `saveSemesterStartAction(date)` takes a real `YYYY-MM-DD`.
- **Spending**: this month's cost as "$X.XX of $15" and today's on-demand calls as "N of 30", each with a bar (`role="progressbar"`, red from 90%).
- **Today's drop** (החבילה של היום): the four sections as מוכן, לא נבנה or עוד לא נבנה (never the stored failure reason), and two buttons. "בניית החבילה של היום" ("תיקון החבילה של היום" when one failed): `rebuildTodayAction()` runs `generateNow` (the same locked `buildDropLocked` build, which keeps `ok` sections and rebuilds failed ones), revalidates `/settings`, and returns `{ message, sections }`: the message from `generateNow` (no key, already building, the four-a-day cap, or "החבילה לא נבנתה הפעם…" when the build throws; the error itself goes only to the server log) or the sections as stored afterwards (`sectionStatuses` in `src/lib/drop/read.ts`). **"כתיבה מחדש של החבילה"** (rewrite today's drop): the first tap turns it into a red "הקישו שוב כדי לכתוב מחדש" for 4 seconds; the second calls `rewriteTodayAction()` (session first), which runs Part 1's `rewriteToday()` (every section rebuilt, `force`, under the same lock and cap; the day's Spark keeps its topic) and returns the same `{ message, sections }`. Both buttons share one pending state ("בונים את החבילה…" / "כותבים מחדש…", both disabled) and one status line. A hint under them says what rewriting does and that it counts as one of the day's four builds.
- **Morning notification**: see [Morning notification](#morning-notification). It sits above Log out.
- **Log out**: a form posting the `logout` action; its `onSubmit` also clears the offline caches (see [Installable app and offline](#installable-app-and-offline) and [auth](auth.md)).

## Widgets

Some visual cards hold an interactive widget: a small live plot with sliders, the moment a concept clicks. A lesson card selects one with a `widget` visual, `{ kind: "widget", widgetId, params: [{ name, value }] }`; the model picks the id and starting values from the catalog in `src/lib/widgets/registry.ts` (`WIDGETS`: title, description and each parameter's label, range, default, step and unit; see [content engine](content-engine.md)), and generation clamps the values. `VisualView` hands the visual to `WidgetHost`.

### How a widget runs

- `WidgetHost` (`src/components/widgets/WidgetHost.tsx`, client): starts from `clampParams(widgetId, params)` (every parameter, defaults for missing ones, clamped), snapped to each parameter's step so a switch like `wave` is always whole. State is local only: nothing is saved, and the card starts fresh each time it mounts. It renders a dark panel (`role="group"`, named by the widget's title in an `h3`, a "Try it" tag) holding the widget component. An unknown id renders "This widget isn't available".
- One component per widget, named after its id (`FourierSeries`, `ComplexPlane`, `Distribution`, `ParticleInBox`, `RcFilter`, `RlcResonance`, `Convolution`, `SamplingAliasing`). Each is plot first, then a one-line readout, then the controls. Each gets `{ values, set }`.
- `parts.tsx`: the pieces the widgets share. `ParamSlider` (the slider for one registry parameter), `Segmented` (native radio buttons in a pill row), `Readout` (an `<output aria-live="polite">`), `Controls` (the controls block, `data-no-swipe`), and `Chart`. `Chart` is an SVG in `Plot`'s style: `viewBox` 320 wide, scales to the card width, faint grid at the ticks, light axes, tick and axis labels, an optional log x axis, contents clipped to the plot area plus unclipped annotations. Main traces use `accentTrace` (the section accent with `Plot`'s glow); reference traces use `faintTrace` (ink at 30%).
- The physics lives in `src/lib/widgets/math.ts` (pure functions, units: Ω, µF, mH, nm, Hz, eV) and the number formatting in `src/lib/widgets/format.ts` (`sig` to 3 significant figures, `si` with SI prefixes such as 159 Hz, 1.59 kHz, 1 ms, 100 kΩ, a typographic minus, super- and subscripts).

### Sliders (`src/components/widgets/Slider.tsx`)

- A native `<input type="range">`: keyboard-operable and announced with its value. `aria-valuetext` is the shown value plus its unit. The label (`<label htmlFor>`) sits above on the left, the current value and unit on the right.
- `.range` styling. The input is 44px tall (`h-11`), so the whole row is the touch target.
- `touch-action: none` (`touch-none`) on the input, so dragging never scrolls the card. The wrapper is `data-no-swipe`, and so is the controls block around it, so a drag that starts on a slider, a switch or a gap between them never swipes the card. `CardPlayer`'s `CONTROLS` selector already covers `input`, `label` and `[data-no-swipe]`, and its arrow-key handler skips inputs, so the player's detection needed no change. `CardPlayer.test.tsx` proves it with real drags.
- Changes reach the widget synchronously on every input event, with no debounce.
- `r_ohm`, `c_uf` and `l_mh` span decades, so they move on a logarithmic scale. The input runs over 240 positions, and each position maps to `min·(max/min)^(pos/240)`, rounded to 2 significant figures, then to the step, then into the range. The midpoint of 0.01–100 µF is therefore 1 µF. The thumb stays where the finger put it while that position still maps to the current value, so the snapping does not make it jump. Resistances show as `si` values (1 kΩ, 100 kΩ).

### The catalog

| Widget | Plot | Controls | Readout |
|---|---|---|---|
| `fourier-series` | The target wave (dashed, faint) behind the partial sum (accent) over two periods, `t` from 0 to 4π. The targets are drawn exactly, jumps and corners included. 2000 samples, so the 99th harmonic of a 50-term square wave draws smoothly. | Wave: Square / Sawtooth / Triangle (segmented). Harmonics slider. | "7 harmonics · Square wave" |
| `complex-plane` | z (ink arrow) and z^power (accent arrow) on the plane, with the unit circle and the powers in between as dots on a dashed spiral from 1. The scale fits every power (1.5, 2, 3 or 5 × 10ᵏ). Drag on the plane to move z (snapped to 0.1). While dragging the scale holds still, so z stays under the finger, and it refits on release. The plane is `touch-none` and `data-no-swipe`. | Real part, imaginary part, power. | "z = 1.41∠45° · z² = 2∠90°" (power 1 is labelled plain z, never z¹) |
| `distribution` | Binomial (k = 0…n) and Poisson (k = 0…30) as bars with the y axis fitted to the peak. Normal as a filled curve on fixed axes (x −10…10, density 0…2.1), so a narrower curve visibly rises. The mean is dashed. | Kind: Binomial / Normal / Poisson (segmented). Only that kind's sliders: n and p, mean and sd, or λ. | "Mean 10 · SD 2.24" |
| `particle-in-box` | ψ (accent) and \|ψ\|² (filled), both scaled to a peak of 1 across the box, between the walls. Below them an energy ruler (log scale, 0.01 eV to 2 keV) shows all six levels for this width with n highlighted; narrowing the box slides the whole ladder up as 1/L². | n, box width. | "E₂ = 1.5 eV · n = 2" |
| `rc-filter` | Gain in dB against frequency on a fixed log axis (0.01 Hz to 1 MHz, 0 to −60 dB), with the −3 dB line and the cutoff marked and labelled. Below it, the step response over five time constants (the 1 V input dashed), with τ marked at 63% and the time ticks in real units. | Resistance, capacitance (both log). | "Cutoff 159 Hz · τ = 1 ms" |
| `rlc-resonance` | The series circuit's current relative to its peak (R/\|Z\|) against frequency, on a fixed log axis (10 Hz to 1 MHz), with the 0.71 line and f₀ marked. Extra samples across ±4 bandwidths of f₀, so a Q in the thousands still draws its full peak. | Resistance, inductance, capacitance (all log). | "f₀ = 1.59 kHz · Q = 2" |
| `convolution` | Top: pulse A fixed at 0 (ink), pulse B at t (accent), with their overlap shaded. Below: (A∗B)(t) built in accent up to the current t, the rest as a faint preview, and a dot at the current value. | A "Shift t" scrubber (−3.5…3.5, local to the widget, not a lesson parameter), width A, width B. | "Overlap area 0.2 at t = −0.8" |
| `sampling-aliasing` | One second: the true sine (faint), the samples as dots on stems, and the slowest sine through the samples (accent, sign-flipped when it folds), i.e. what the samples appear to be. Below half the sample rate the two curves coincide. | Signal frequency, sample rate. | "Appears as 1 Hz · aliased (f > fs/2)", "not aliased", or "at the Nyquist limit" |

### Dev gallery

`/dev/widgets` renders all eight widgets with default parameters in Spark's accent, each in a tile under its id and title. It sits inside the `(app)` group, so the passcode gate applies. In production it calls `notFound()`.

## Installable app and offline

It installs to the home screen and today's drop stays readable on a flaky connection (exactly what is and is not offline is listed below).

- **Manifest**: `src/app/manifest.ts`, served at `/manifest.webmanifest`. Name "Engineeration", `display: standalone`, `start_url: /`, theme and background `#0B0F1A`, icons 192, 512 and a maskable 512. The root layout adds `appleWebApp` (title, `black` status bar) and the `apple-touch-icon`; `themeColor` was already in its viewport.
- **Icons**: `public/icons/` (`icon-192.png`, `icon-512.png` rounded on transparent, `icon-maskable-512.png` full bleed with the bolt inside the safe zone, `apple-touch-icon.png` 180 full bleed) and `src/app/favicon.ico`: a `#FFD60A` lightning bolt on `#0B0F1A`. `node scripts/make-icons.mjs` regenerates them (no dependencies; it rasterises with supersampling and encodes PNG with `node:zlib`).
- **Service worker**: `public/sw.js`, plain JavaScript, nothing precached, registered by `RegisterServiceWorker` (client, in the `(app)` layout; scope `/`, `updateViaCache: 'none'`). It handles only same-origin `GET` requests that are navigations or under `/_next/static/` or `/icons/`, and never `/api/*` or `/login` (so Server Action `POST`s are never touched). Network first: a 200 `basic` response is stored in the cache `engineeration-v1` and the cache answers when the network fails. A redirected response (for example to `/login`) is never stored. The cache holds at most 60 entries, oldest dropped first; `activate` deletes caches of older versions (bump `CACHE_VERSION` to retire them all). A navigation to a page that was never cached gets a small built-in offline page (dark, 503) instead of the browser error. Client-side route changes (`next/link`) fetch data with `GET`s the worker ignores; offline such a tap fails and Next falls back to a full load of the URL, which the cache answers if that page is stored.
- **Warming today's pages**: when Today renders with today's drop, `WarmTodaysPages` (client, renders nothing) calls `warmTodaysPages(date, todaysPageUrls(drop))` (`src/lib/pwa/client.ts`). Online only (`navigator.onLine`) and at most once per date per page load, it posts `{ type: 'warm', urls }` to the active worker. The URLs are those of the sections whose status is `ok`: `/lesson/<date>/spark`, `/lesson/<date>/wider`, `/signal/<date>`, `/founder/<date>`, plus `/lesson/<date>/founder` for a teardown. The worker keeps at most 8 (`MAX_WARM`) that pass `isWarmable` (a same-origin path, never `/api` or `/login`), fetches each with `credentials: 'same-origin'`, and stores it under the navigation rules (200, `basic`, not redirected, never `/login`), so a session that expired (a redirect to `/login`) stores nothing. A failed fetch is skipped. Rendering those pages on the server marks nothing done (Signal completes from a client effect).
- **What works offline**: Today and any page loaded with a full navigation while online (opening the app, a reload); today's built section pages once Today has been opened online that day, even if he never opened them; static assets already fetched. **What does not**: pages only visited by in-app navigation and never warmed (other days in the archive, the map, quests, ideas, settings) show the offline page; anything that writes or calls the model (completing a lesson, flagging, Ask, pushback, stress-test, saving) needs the network; a warmed page is a snapshot from when Today asked for it; with more than 60 entries the oldest are dropped, warmed pages included. A warmed page's HTML is stored, but its scripts (`/_next/static/`) are only in the cache once they have been loaded online, so whether a never-opened lesson is fully interactive offline depends on that; this, and the whole offline path, has not been checked in a real browser or on a phone.
- **The rules are tested, the worker mirrors them**: `src/lib/pwa/cache-rules.ts` (`shouldHandle`, `isCacheable` and the constants) is unit-tested; `sw.js` repeats the rules by hand and `cache-rules.test.ts` reads it as text and asserts its constants equal the module's. `sw-behavior.test.ts` runs `sw.js` itself against a fake Cache API (cache fallback, offline page, no caching of a redirect to `/login`, the bound, `activate`, the clear message, and `warm`: stores cacheable pages with credentials, skips a redirect to `/login` and never fetches `/api`, `/login` or another origin, an offline navigation to a warmed page is answered from the cache, one failed fetch does not stop the others). `cache-rules.test.ts` also checks `MAX_WARM` and that `sw.js` has `isWarmable` and the `warm` message.
- **Headers** (`next.config.ts`, from the Next PWA guide): `nosniff`, `X-Frame-Options: DENY` and a strict referrer policy on every route; `/sw.js` is `application/javascript`, `no-cache, no-store, must-revalidate`, with `Content-Security-Policy: default-src 'self'; script-src 'self'`.
- **Log out clears the caches**: pages cached on the phone hold his data, so the Log out form's `onSubmit` calls `clearOfflineCaches()` (`src/lib/pwa/client.ts`), which posts `{ type: 'clear-caches' }` to the worker (it deletes every `engineeration-*` cache) and also deletes them directly.
- **`InstallHint`** (client, on Today only, under the header): on iOS Safari outside standalone mode, one dismissible "Add to Home Screen" note; dismissal is kept in `localStorage` (`engineeration:install-hint-dismissed`). iPhone notifications only work from the home screen app. Detection is in `src/lib/pwa/client.ts` (`isIosSafari`, `isStandalone`).

## Morning notification

Settings has a "Morning notification" section (`MorningNotification.tsx`, client, built on the shared `Panel`): one line saying what it does, the state, and a switch. States: On, Off, "Not supported in this browser", "Blocked in browser settings", "Notifications are not configured yet" (no `VAPID_PUBLIC_KEY`), and on iOS Safari outside standalone mode a request to add the app to the Home Screen first. Turning it on asks for permission, first removes any existing browser subscription (it unsubscribes it and, best effort, calls `unsubscribePushAction` for its endpoint; a subscription left under an older VAPID key would otherwise make every subscribe fail), then subscribes through the service worker with the VAPID public key and saves the subscription with `subscribePushAction`; turning it off unsubscribes and calls `unsubscribePushAction(endpoint)`. If saving fails the browser subscription is undone and the section says so. The public key reaches the client as a server-rendered prop (`process.env.VAPID_PUBLIC_KEY` read in the page), never a `NEXT_PUBLIC_` variable.

- **Actions** (`src/app/actions/push.ts`, `requireSession()` first): `subscribePushAction(sub)` validates with zod (an `https:` endpoint, non-empty `p256dh` and `auth`) and `unsubscribePushAction(endpoint)`.
- **Service** (`src/lib/push/service.ts`): subscriptions live in the store under `push`. `saveSubscription` is deduplicated by endpoint and keeps the newest 5. `notifyDropReady(store, drop, send?)` sends `{ title: "Today's drop is ready", body, url: "/" }` to every subscription (body: the Spark title when Spark is `ok`, else "Your daily drop is here"), removes any that answer 404 or 410, keeps the rest on other failures, and returns how many were sent. The default sender (`createWebPushSender`) uses `web-push` with `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`; if one is missing it sends nothing and returns 0, never throwing. See [deploy](deploy.md) for the keys.
- **When it fires**: at the end of `buildDrop`, after the save and bookkeeping, only when that run built Spark (a re-run that merely kept an `ok` Spark does not notify again), inside a `try` that logs one `console.warn` on failure. `BuildDeps.notifyDropReady` lets tests inject it. See [daily drop](daily-drop.md).
- **In the worker**: `push` shows the notification (icon `/icons/icon-192.png`, tag `daily-drop`); `notificationclick` focuses an open window and navigates it to the payload's `url` (a same-site path only, default `/`), or opens one.

## Tests

Task 17: `src/lib/push/service.test.ts` (410 removes and the count is 1, same endpoint twice keeps one, 500 keeps, 404 removes, a subscription saved during the sends survives, payload and body, no VAPID means 0, the five-entry cap, zod refusals), `src/lib/pwa/cache-rules.test.ts`, `src/lib/pwa/sw-behavior.test.ts`, `src/lib/pwa/client.test.ts`, `src/app/manifest.test.ts`, `src/app/actions/push.test.ts`, `InstallHint.test.tsx`, `MorningNotification.test.tsx`, the logout and notification cases in `SettingsView.test.tsx`, the settings page test, and the "morning notification" cases in `src/lib/drop/build.test.ts` (notifies once with the saved drop, not when Spark failed or was already ok, a repair run that builds Spark does, a throwing or rejecting notifier still resolves with one warning).

Task 16: `src/components/MapView.test.tsx` (the brief's cases: a done topic links to its lesson, a dim topic's sheet calls `onRequest`, "1 / 12"; plus half-lit links, the requested state after a request and from props, a failed request, closing, the overall count, opening a group, and `mapGroups`), `src/data/quests.test.ts`, `src/lib/quests/service.test.ts` (order, statuses, resume bullets, unknown id and status, concurrent changes), `src/components/QuestList.test.tsx`, `src/components/IdeaEditor.test.tsx`, `src/components/SettingsView.test.tsx`, the four action tests in `src/app/actions/` (session first, validation, the stress-test gate, key, failure and empty answer, the rebuild's statuses), the four page tests, the new `TabBar` cases and the `updateSettings` and `addIdea` additions.

Task 15: `src/app/api/ask/route.test.ts` (stream body equals the chunks, history cut and lesson in the prompt, 429 at 30 calls and at the monthly ceiling with no model call, 404s, every 400, 401 before anything, 503), `src/app/actions/founder.test.ts`, `src/lib/ideas/service.test.ts` (including 10 concurrent adds), `src/components/AskBox.test.tsx`, the Signal and Founder page tests, and the Ask cases in `CardPlayer.test.tsx`.

`src/components/widgets/WidgetHost.test.tsx`: the RC cutoff "159 Hz" and a slider changing it, log-scale sliders (the midpoint is 1 µF), clamped starting values, the Fourier segmented control and the harmonics slider, distribution kinds showing only their own sliders, every readout, the unknown-id fallback, slider touch targets (`h-11`, `touch-none`, inside `data-no-swipe`), and one smoke test per widget with default parameters. `src/lib/widgets/math.test.ts` covers the brief's values and more: RC roll-off, RLC peak and bandwidth, the sawtooth and triangle partial sums approaching the true wave, pmfs summing to 1, the normal integrating to 1, box energy scaling, alias folding, the convolution peak at min(a, b), complex powers. `src/lib/widgets/format.test.ts` and `src/app/(app)/dev/widgets/page.test.tsx` (renders all eight; a 404 in production) cover the rest.

`src/components/cards/CardPlayer.test.tsx` (the brief's end-to-end run, celebration and streak, retry after a failed save, arrow keys at both ends and inside a field, a wrong answer marked, locked and still answered on return, tap zones and taps on controls, flagging, AI-written on every card, formula, Hebrew chip and inline `<bdi>`, plot and the live widget, a widget card that a drag from its slider, wave switch or the gaps between them never swipes while a drag from the card body does (with a `PointerEvent` stand-in, since jsdom has none), arrow keys on a focused slider, a slider tap in the right third, deeper link attributes, close link and progress bar, `swipeStep`), `src/components/cards/Formula.test.tsx`, `src/app/actions/lessons.test.ts` (session first, validation, idempotent completion and the returned streak, flag append, duplicate and concurrent flags), `src/app/(app)/lesson/[date]/[section]/page.test.tsx` (Spark, Wider World, founder teardown, and each 404 case), `src/components/TabBar.test.tsx` (hidden on lessons).

`src/components/TodayView.test.tsx` (tiles, links, checks, failed sections, streak text, stale and missing drops, pending button), `src/app/actions/drop.test.ts` (session first, no key, lock busy, failure), `src/lib/drop/build-lock.test.ts` (lock and `buildDropLocked`), the cron route test (skips while a fresh lock is held, builds over a stale one, clears the lock when the build throws), `src/app/(app)/archive/page.test.tsx` (rows link to `/archive/<date>`), `src/app/(app)/archive/[date]/page.test.tsx` (tiles and checks, no controls with a failed section, 404s). `src/test/setup.ts` registers Testing Library's `cleanup` after each test (Vitest globals are off).

## Hebrew interface (Part 2)

The interface is Hebrew and right to left; the design and its reasons are in [design system](design-system.md#hebrew-right-to-left), the type in [fonts](fonts.md). Where things live:

- `src/i18n/he.ts`: every interface string, the section names, tag, status and category names for display, widget titles and slider labels, `count()` for Hebrew counts. `SECTIONS`, `streakText` and `PAUSE_MESSAGES` read from or match it.
- `src/lib/time.ts`: `shortDay`, `longDay`, `weekdayName`, `dayParts` (he-IL, Asia/Jerusalem, Western digits).
- `src/components/cards/Bidi.tsx`: `isHebrew` (counted in words), `dirOf` (a content block's direction by its dominant script, so a Hebrew headline that starts with "Intel" is still rtl), `Bidi` (isolates the minority script; in Hebrew text a left-to-right run includes numbers tied to Latin letters or operators, so "50 Hz", "1/k", "f = 1/T" and "-3 dB" keep their order, while bare numbers, times and years are left to the browser; a text with no Hebrew in it, such as a quiz option "1/RC", is one left-to-right island; `base` forces the reading for a single word of a Hebrew sentence, which is how `WordLight` uses it). `cards/direction.ts`: `lessonIsHebrew`, which gives an English lesson's card area `dir="ltr" lang="en"`.
- `CardPlayer.tsx`: `swipeStep`, `tapStep`, `keyStep` (next is on the left).
- `formula-steps.ts`: Hebrew clause breaks and prefix-aware cue words.
- `widgets/parts.tsx`: `Ltr` for a number or formula inside a Hebrew readout; `Readout` is `dir="auto"`; the slider's input is `dir="ltr"`.
- `globals.css`: the font stacks, `svg { direction: ltr }`, and `.page-clip`, the horizontal clip on a wrapper inside `<body>` (on `<body>` it reaches the viewport as `hidden`, which script and scroll anchoring can scroll; in RTL the spill is on the scrollable side).
- Tests: `Bidi.test.tsx` (direction, isolation, word units, lesson language), `formula-steps.test.ts` (Hebrew pieces, cues with prefixes, no false matches, a sentence with no cue), `CardPlayer.test.tsx` (the reversed keys, taps and swipes; an English lesson left to right), `SettingsView.test.tsx` (the rewrite's two taps), `settings.test.ts` (`rewriteTodayAction`), `time.test.ts` (Hebrew dates), `TabBar.test.tsx` (tab order), `passcode-pad.test.tsx` (the keypad stays LTR), and every component test now asserts the Hebrew strings.
