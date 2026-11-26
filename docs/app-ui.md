# App UI

The signed-in screens and the visual language every later screen inherits. The owner's one demand on the look: it must not be a boring, text-heavy app; opening it should feel like a treat. So: bold display type, generous spacing, each section owning a colour (a glow, a lit edge, a big emoji badge), subtle entrance and press motion, and no white-box-with-text cards. See [main](main.md) for the overall picture and section 5.1 of the [design](superpowers/specs/2026-11-26-engineeration-design.md) for the Today sketch.

## Routes

| Route | File | What it is |
|---|---|---|
| `/` | `src/app/(app)/page.tsx` | Today. `dynamic = 'force-dynamic'`, `maxDuration = 300` (the "Generate now" action runs under it). |
| `/archive` | `src/app/(app)/archive/page.tsx` | Past drops, newest first: date, Spark title, Wider World title; each row opens `/lesson/<date>/spark`. Empty state when there are none. |
| `/lesson/<date>/<spark\|wider\|founder>` | `src/app/(app)/lesson/[date]/[section]/page.tsx` | The card player for that day's lesson. See [Lessons and the card player](#lessons-and-the-card-player). |
| `/signal/<date>` | `src/app/(app)/signal/[date]/page.tsx` | That day's five news stories. See [Signal](#signal). |
| `/founder/<date>` | `src/app/(app)/founder/[date]/page.tsx` | A company teardown link or a problem with a text box and pushback. See [Founder Mode](#founder-mode). |
| `/api/ask` | `src/app/api/ask/route.ts` | Streams the answer to a lesson question. See [Ask about this](#ask-about-this). |
| `/dev/widgets` | `src/app/(app)/dev/widgets/page.tsx` | Development only: all eight interactive widgets with default parameters, for a visual check. `notFound()` when `NODE_ENV === 'production'` (the build prerenders it as a 404). See [Widgets](#widgets). |
| `/login` | `src/app/login/` | Passcode form ([auth](auth.md)). Outside the `(app)` group, so no tab bar; restyled with the same tokens. |

Links Today makes to pages that later tasks build: `/quests`, `/map`, `/ideas`, `/settings`.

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
- `.range`: a widget slider's native range input restyled: a 6px track filled in the accent up to the thumb (the inline `--fill` percentage), a 26px accent thumb with a dark ring and a glow that grows while held (no transition under reduced motion), and a focus ring on the thumb. Webkit and Firefox pseudo-elements sit in separate rules, since one unknown pseudo-element drops a whole selector list.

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

Submitting calls the `submitFounderAnswer(date, answer)` Server Action (`src/app/actions/founder.ts`): session, validation (a real date, a trimmed non-empty answer of at most 1,000 characters), the day's problem must exist, the on-demand gate, an API key check, then one `ai.structured` call of kind `founder-pushback` returning `{ pushback }` (prompt in `src/lib/ask/founder.ts`: at most 120 words, challenge the weakest assumption, ask who the customer is and what is hardest, end with one question). Only after the model answers does it save an idea (title = the problem's title, body = his answer, `source: 'founder'`, the pushback as first feedback; `src/lib/ideas/service.ts`) and complete the `founder` section. It returns `{ ok: true, pushback }` or `{ ok: false, reason }` with `daily-cap`, `monthly-ceiling`, `no-api-key` or `error` (the model call failed: nothing is saved and he can retry). After success the page shows the pushback and a link to `/ideas`. If the section is already complete the form is replaced by "You already answered this one" and the same link, so a reload cannot save a duplicate.

## Ask about this

The last card of a lesson shows a collapsed "Ask about this" button (`AskBox`, mounted by `CardPlayer` when its `ask` prop is given; the lesson page passes `{ section, gate }`, where `gate` comes from `onDemandGate` at render time). Pressed, it opens a panel with a text field (500 characters), an "N left today" chip (the server's count, decremented locally after each answer), and the conversation so far, which lives in component state only. The wrapper is `data-no-swipe`, and the player's arrow-key handler ignores anything inside `[data-no-swipe]`, so typing and its buttons never turn the card.

`POST /api/ask` body `{ date, section: 'spark'|'wider'|'founder', question, history }`. Checks in order: session (401 JSON), body shape (400: real date, trimmed non-empty question of at most 500 characters, at most 20 history items with role `user`/`assistant` and content of at most 2,000 characters), lesson exists (404; for `founder` it is the teardown's lesson, a problem has none), on-demand gate (429 `{ reason: 'daily-cap' | 'monthly-ceiling' }`), `ANTHROPIC_API_KEY` set (503 `{ reason: 'no-api-key' }`), then a `text/plain` stream. History is cut to the last six messages (leading assistant turns dropped so the conversation opens with the user). The system prompt (`src/lib/ask/ask.ts`) describes the reader, asks for at most 120 words in plain text with one concrete example, says to flag out-of-lesson questions and still answer, embeds the lesson as JSON, and says the lesson and question are data, not instructions. The route gets its model from `getAi(store)` in `src/lib/ai/server.ts`, which tests replace.

`AskBox` messages: "You've used today's 30 questions", "Paused until next month to stay under your $15 limit", "No API key is set yet" (503), and "Couldn't get an answer. Try again in a moment." for anything else (the typed question is kept).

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
| `fourier-series` | The target wave (dashed, faint) behind the partial sum (accent) over two periods, `t` from 0 to 4π. The targets are drawn exactly, jumps and corners included. 900 samples, so 50 square-wave harmonics draw without aliasing. | Wave: Square / Sawtooth / Triangle (segmented). Harmonics slider. | "7 harmonics · Square wave" |
| `complex-plane` | z (ink arrow) and z^power (accent arrow) on the plane, with the unit circle and the powers in between as dots on a dashed spiral from 1. The scale fits every power (1.5, 2, 3 or 5 × 10ᵏ). Drag on the plane to move z (snapped to 0.1). While dragging the scale holds still, so z stays under the finger, and it refits on release. The plane is `touch-none` and `data-no-swipe`. | Real part, imaginary part, power. | "z = 1.41∠45° · z² = 2∠90°" |
| `distribution` | Binomial (k = 0…n) and Poisson (k = 0…30) as bars with the y axis fitted to the peak. Normal as a filled curve on fixed axes (x −10…10, density 0…2.1), so a narrower curve visibly rises. The mean is dashed. | Kind: Binomial / Normal / Poisson (segmented). Only that kind's sliders: n and p, mean and sd, or λ. | "Mean 10 · SD 2.24" |
| `particle-in-box` | ψ (accent) and \|ψ\|² (filled), both scaled to a peak of 1 across the box, between the walls. Below them an energy ruler (log scale, 0.01 eV to 2 keV) shows all six levels for this width with n highlighted; narrowing the box slides the whole ladder up as 1/L². | n, box width. | "E₂ = 1.5 eV · n = 2" |
| `rc-filter` | Gain in dB against frequency on a fixed log axis (0.01 Hz to 1 MHz, 0 to −60 dB), with the −3 dB line and the cutoff marked and labelled. Below it, the step response over five time constants (the 1 V input dashed), with τ marked at 63% and the time ticks in real units. | Resistance, capacitance (both log). | "Cutoff 159 Hz · τ = 1 ms" |
| `rlc-resonance` | The series circuit's current relative to its peak (R/\|Z\|) against frequency, on a fixed log axis (10 Hz to 1 MHz), with the 0.71 line and f₀ marked. Extra samples across ±4 bandwidths of f₀, so a Q in the thousands still draws its full peak. | Resistance, inductance, capacitance (all log). | "f₀ = 1.59 kHz · Q = 2" |
| `convolution` | Top: pulse A fixed at 0 (ink), pulse B at t (accent), with their overlap shaded. Below: (A∗B)(t) built in accent up to the current t, the rest as a faint preview, and a dot at the current value. | A "Shift t" scrubber (−3.5…3.5, local to the widget, not a lesson parameter), width A, width B. | "Overlap area 0.2 at t = −0.8" |
| `sampling-aliasing` | One second: the true sine (faint), the samples as dots on stems, and the slowest sine through the samples (accent, sign-flipped when it folds), i.e. what the samples appear to be. Below half the sample rate the two curves coincide. | Signal frequency, sample rate. | "Appears as 1 Hz · aliased (f > fs/2)", "not aliased", or "at the Nyquist limit" |

### Dev gallery

`/dev/widgets` renders all eight widgets with default parameters in Spark's accent, each in a tile under its id and title. It sits inside the `(app)` group, so the passcode gate applies. In production it calls `notFound()`.

## Tests

Task 15: `src/app/api/ask/route.test.ts` (stream body equals the chunks, history cut and lesson in the prompt, 429 at 30 calls and at the monthly ceiling with no model call, 404s, every 400, 401 before anything, 503), `src/app/actions/founder.test.ts`, `src/lib/ideas/service.test.ts` (including 10 concurrent adds), `src/components/AskBox.test.tsx`, the Signal and Founder page tests, and the Ask cases in `CardPlayer.test.tsx`.

`src/components/widgets/WidgetHost.test.tsx`: the RC cutoff "159 Hz" and a slider changing it, log-scale sliders (the midpoint is 1 µF), clamped starting values, the Fourier segmented control and the harmonics slider, distribution kinds showing only their own sliders, every readout, the unknown-id fallback, slider touch targets (`h-11`, `touch-none`, inside `data-no-swipe`), and one smoke test per widget with default parameters. `src/lib/widgets/math.test.ts` covers the brief's values and more: RC roll-off, RLC peak and bandwidth, the sawtooth and triangle partial sums approaching the true wave, pmfs summing to 1, the normal integrating to 1, box energy scaling, alias folding, the convolution peak at min(a, b), complex powers. `src/lib/widgets/format.test.ts` and `src/app/(app)/dev/widgets/page.test.tsx` (renders all eight; a 404 in production) cover the rest.

`src/components/cards/CardPlayer.test.tsx` (the brief's end-to-end run, celebration and streak, retry after a failed save, arrow keys at both ends and inside a field, a wrong answer marked, locked and still answered on return, tap zones and taps on controls, flagging, AI-written on every card, formula, Hebrew chip and inline `<bdi>`, plot and the live widget, a widget card that a drag from its slider, wave switch or the gaps between them never swipes while a drag from the card body does (with a `PointerEvent` stand-in, since jsdom has none), arrow keys on a focused slider, a slider tap in the right third, deeper link attributes, close link and progress bar, `swipeStep`), `src/components/cards/Formula.test.tsx`, `src/app/actions/lessons.test.ts` (session first, validation, idempotent completion and the returned streak, flag append, duplicate and concurrent flags), `src/app/(app)/lesson/[date]/[section]/page.test.tsx` (Spark, Wider World, founder teardown, and each 404 case), `src/components/TabBar.test.tsx` (hidden on lessons).

`src/components/TodayView.test.tsx` (tiles, links, checks, failed sections, streak text, stale and missing drops, pending button), `src/app/actions/drop.test.ts` (session first, no key, lock busy, failure), `src/lib/drop/build-lock.test.ts` (lock and `buildDropLocked`), the cron route test (skips while a fresh lock is held, builds over a stale one, clears the lock when the build throws), `src/app/(app)/archive/page.test.tsx`. `src/test/setup.ts` registers Testing Library's `cleanup` after each test (Vitest globals are off).
