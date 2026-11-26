# App UI

The signed-in screens and the visual language every later screen inherits. The owner's one demand on the look: it must not be a boring, text-heavy app; opening it should feel like a treat. So: bold display type, generous spacing, each section owning a colour (a glow, a lit edge, a big emoji badge), subtle entrance and press motion, and no white-box-with-text cards. See [main](main.md) for the overall picture and section 5.1 of the [design](superpowers/specs/2026-11-26-engineeration-design.md) for the Today sketch.

## Routes

| Route | File | What it is |
|---|---|---|
| `/` | `src/app/(app)/page.tsx` | Today. `dynamic = 'force-dynamic'`, `maxDuration = 300` (the "Generate now" action runs under it). |
| `/archive` | `src/app/(app)/archive/page.tsx` | Past drops, newest first: date, Spark title, Wider World title; each row opens `/lesson/<date>/spark`. Empty state when there are none. |
| `/lesson/<date>/<spark\|wider\|founder>` | `src/app/(app)/lesson/[date]/[section]/page.tsx` | The card player for that day's lesson. See [Lessons and the card player](#lessons-and-the-card-player). |
| `/login` | `src/app/login/` | Passcode form ([auth](auth.md)). Outside the `(app)` group, so no tab bar; restyled with the same tokens. |

Links Today already makes to pages that later tasks build: `/signal/<date>`, `/founder/<date>`, `/quests`, `/map`, `/ideas`, `/settings`.

`src/app/(app)/layout.tsx` is the shell for every signed-in page: a centred column at most 430px wide with a 16px gutter, top padding clear of the notch (`env(safe-area-inset-top)`), bottom padding clear of the tab bar plus the home indicator, wrapped in `MotionProvider`. The root layout (`src/app/layout.tsx`) loads the fonts, sets the title and description, and the viewport (`viewportFit: 'cover'`, dark colour scheme, theme colour `#0B0F1A`).

## Design tokens (`src/app/globals.css`)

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

Motion rules: `motion` does the press (`whileTap` scale 0.97) and hover lift on tiles; CSS `active:scale-*` does the smaller controls. `MotionProvider` sets `MotionConfig reducedMotion="user"`, and `@media (prefers-reduced-motion: reduce)` turns off `.rise` and `.wave-drift` (plus `motion-reduce:` utilities on spinners and transitions). Touch targets are at least 44px.

## Components (`src/components/`)

- `sections.ts`: `SECTIONS` (name, emoji, accent for `spark`, `wider`, `signal`, `founder`, `levelup`) and `accentStyle`. Plain data, so server and client code can import it.
- `TodayView.tsx`: the Today screen, presentational. Props `drop`, `today`, `streak`, `completed` (progress keys `${date}:${section}`) and `generate` (the Server Action, passed in). It imports nothing from the store or the server (only types), so tests render it directly.
- `SectionTile.tsx` (client): one section card, hero (Spark) or grid. `href: null` renders "Unavailable today" and no link. `done` adds a check (`aria-label="Done"`).
- `StreakBadge.tsx`: the flame pill. `streakText`: `N days`, `1 day`, or "Start your streak" at 0.
- `GenerateNowButton.tsx` (client): `useActionState` around the passed action; disabled with a spinner and "Building your drop…" while pending; shows the returned message in a `role="status"` line.
- `TabBar.tsx` (client): fixed four tabs (Today, Map, Quests, Ideas), blurred dark bar, bottom padding `env(safe-area-inset-bottom)`. Active tab in its accent with a top marker and `aria-current="page"`; Today stays active on every screen it opens (Signal, Founder, archive, settings). Hidden on `/lesson/*`, which plays full screen.
- `MotionProvider.tsx` (client): the `MotionConfig` wrapper.

## What Today shows

1. Streak pill (`currentStreak(progress.streak, today)`, so a streak already lost reads "Start your streak" instead of a dead number) and a gear link to `/settings`.
2. "Today" and the date (`shortDay`, e.g. `Thu 26 Nov`).
3. If the latest drop is not today's (or there is none): a "Today's drop isn't ready yet" card with **Generate now**. An older drop is still shown below it under "From <date>", with its own links and checks.
4. Spark hero tile: course label, title, `N min · N cards`, play button.
5. Two-by-two grid: Wider World (domain label, title), Signal (`N stories`, up to three distinct tags), Founder ("Company teardown: <company>" or "Today's problem: <title>"), Level Up (this week's quest title, else "Your quests"; always links to `/quests`).
6. "Past drops" link to `/archive`.

A completed section shows a check. A `failed` section shows "Unavailable today" and is not a link.

## How pages read the store

Server pages call `getStore()` and the readers, then pass plain props: Today reads `latestDrop(store, israelDate())` and `getProgress(store)` in parallel; Archive reads `listDrops(store)`. Pages are `force-dynamic`, so every request reads the store (no prerendered copy). The proxy gates the pages; Server Actions still call `requireSession()` themselves ([auth](auth.md)).

## Generate now

`generateNow()` in `src/app/actions/drop.ts` returns `{ message } | null`:

1. `await requireSession()` first.
2. No `ANTHROPIC_API_KEY`: returns `{ message: "No API key is set yet" }` (no throw, no build).
3. Otherwise builds today's drop through `buildDropLocked` (`src/lib/drop/build-lock.ts`), the same locked entry point the cron route and `npm run drop:generate` use, so none of the three can start a build of a date another is already building. The lock is the store key `building:<date>` holding the start time in ms, taken atomically with `store.update`. A lock younger than 6 minutes (`BUILD_LOCK_STALE_MS`) means a build is in flight: nothing is started and the action returns "Already building today's drop…". An older one is treated as left over from a build that died and is taken over. The key is cleared when the build ends, also on failure, but only if it still holds this run's timestamp (a newer takeover is left alone). See [daily drop](daily-drop.md#one-build-at-a-time) for what the other two callers do when the lock is held.
4. A thrown build becomes `{ message: "Couldn't build the drop: …" }`.
5. `revalidatePath('/')` in every case after the session and key checks, so the page re-renders with whatever is stored.

## Lessons and the card player

### Route

`/lesson/<date>/<section>` (`force-dynamic`) reads `getDrop(store, date)` and plays one lesson: `spark` and `wider` play that section's lesson, `founder` plays a company teardown's lesson. It calls `notFound()` for a date that is not a real `YYYY-MM-DD` (`isDateString` in `src/lib/time.ts`), a section other than those three, a day with no stored drop, a `failed` section, and a founder `problem` (Task 15's `/founder/<date>` shows those). It passes `completeLessonAction` and `flagCardAction` to `CardPlayer` bound to the date and section.

The page lives in the `(app)` group (so the passcode gate and `MotionProvider` apply) but is immersive: `TabBar` renders nothing on `/lesson/*`, and the player is a fixed full-viewport layer (`100dvh`, safe-area padding top and bottom, the same 430px column) in the lesson's section accent. A close button (top left, `aria-label="Close lesson"`) links to `/`.

### Navigation

- One card on screen at a time (`<section aria-roledescription="card" aria-label="Card N of M">`), with a segmented progress bar (`role="progressbar"`) and an `N/M` counter on top, and a bottom bar with Back and Next (Done on the last card).
- Tap the right third of a card for next, the left third for back; the middle third does nothing. Taps on controls (`a`, `button`, inputs, labels, `[role="slider"]`, `[data-no-swipe]`) never turn the card.
- Swipe: the card follows the finger horizontally (motion `drag="x"`, started through drag controls only from a non-control target, so sliders and buttons never drag the card). A drag of 80px, or a flick of at least 24px at 500px/s, turns the card (`swipeStep`); otherwise it springs back. A blocked direction (first card, unanswered quiz) is stiff. The card has `touch-action: pan-y`, so vertical scrolling inside a tall card still works; each card scrolls on its own with `overscroll-behavior: contain`.
- Arrow keys Left and Right on desktop, ignored while typing in a field or on a slider and with modifier keys.
- Cards change with a `motion` spring (slide in from the side you are going to). Under reduced motion `MotionConfig` drops the slide and keeps a short fade. A card sliding out is `inert` and `aria-hidden`.
- A quiz holds Next (and swipe, tap and the arrow key) until it is answered. Quiz answers live in the player, so going back to a quiz shows it answered.

### How each card renders (`src/components/cards/CardView.tsx`)

Every card is a full-height `.tile` with scrolling content and a footer strip: "AI-written" on the left, the flag control on the right. Text blocks carry `dir="auto"` and go through `Bidi` (`src/components/cards/Bidi.tsx`), which wraps each inline Hebrew run (e.g. "impedance (עכבה)") in `<bdi lang="he">` so it reads right to left without flipping the English or the parentheses around it.

| Card | Rendering |
|---|---|
| Hook | Centred: the emoji large in a round accent badge, the text big in the display font. |
| Idea | "The idea" kicker, title, the Hebrew gloss as a chip (`English term:` then the Hebrew in a `dir="rtl" lang="he"` span), the text, then the formula on its own line in a dark box via `Formula`. A formula wider than the card scrolls sideways inside its box (`data-no-swipe`). |
| Analogy | "Think of it like" kicker, the emoji in a square badge, the text in the display font. |
| Visual | "See it" kicker, `VisualView`, the caption under it. |
| Real world | `.tile-field` background (blueprint grid, glow from the bottom-left), an "In the real world" chip, title, and the text with an accent rule on its left, anchored to the bottom of the card. Deliberately unlike an idea card. |
| Quiz | `QuizCard`: the question, one full-width button per option named exactly by its text (the A/B/C badge is `aria-hidden`). Answering locks every option (`disabled`), marks the chosen and correct ones (`data-state` `correct`, `wrong`, `other`; green check, red cross), and shows "Correct!" or "Not quite" plus the explanation in a `role="status"` region. |
| Go deeper | "Keep pulling the thread" and one large button per link: `href` from `deeperUrl`, `target="_blank"`, `rel="noopener noreferrer"`, accessible name exactly the label, "YouTube search"/"Web search, opens in a new tab" as its description. |

`Formula` (`src/components/cards/Formula.tsx`) renders KaTeX (`throwOnError: false`, display mode, `trust` off, so model-written TeX cannot inject links or HTML) and imports KaTeX's CSS. TeX KaTeX cannot parse (it would otherwise print a red error span) or a KaTeX exception falls back to the raw string in a `<code>` element.

Visuals (`src/components/visuals/`), all in the section accent:

- `VisualView`: the switch over `Visual.kind`. The `widget` case renders a placeholder box with the widget's title and description from `WIDGETS[widgetId]`; Task 14 swaps that one case for `WidgetHost`.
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

## Tests

`src/components/cards/CardPlayer.test.tsx` (the brief's end-to-end run, celebration and streak, retry after a failed save, arrow keys at both ends and inside a field, a wrong answer marked, locked and still answered on return, tap zones and taps on controls, flagging, AI-written on every card, formula, Hebrew chip and inline `<bdi>`, plot and widget placeholder, deeper link attributes, close link and progress bar, `swipeStep`), `src/components/cards/Formula.test.tsx`, `src/app/actions/lessons.test.ts` (session first, validation, idempotent completion and the returned streak, flag append, duplicate and concurrent flags), `src/app/(app)/lesson/[date]/[section]/page.test.tsx` (Spark, Wider World, founder teardown, and each 404 case), `src/components/TabBar.test.tsx` (hidden on lessons).

`src/components/TodayView.test.tsx` (tiles, links, checks, failed sections, streak text, stale and missing drops, pending button), `src/app/actions/drop.test.ts` (session first, no key, lock busy, failure), `src/lib/drop/build-lock.test.ts` (lock and `buildDropLocked`), the cron route test (skips while a fresh lock is held, builds over a stale one, clears the lock when the build throws), `src/app/(app)/archive/page.test.tsx`. `src/test/setup.ts` registers Testing Library's `cleanup` after each test (Vitest globals are off).
