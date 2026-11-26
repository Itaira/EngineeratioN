# Variation B: Keynote

Back to [main](main.md). Direction: [directions/b.md](directions/b.md). Fonts: [fonts.md](fonts.md). Built 2026-11-26 on port 4102.

Every morning is a launch event for one idea: a single object of light on a black stage, one sentence, one button.

## Tokens (`src/app/globals.css`)

`--color-bg #000`, `--color-ink #F5F5F7`, `--color-mute #86868B` (eyebrows, the quiet half of two-tone sentences), `--color-dim #3A3A3C` (unlit silhouettes, never text), `--color-unlit #636366` (unlit digits such as a zero streak: 3.5:1, the darkest grey that still passes as large text; added in the [review](review.md)). Section lights: Spark `#FFD60A`, Wider `#B79CFF`, Signal `#5EE6FF`, Founder `#FF8A4C`, Level Up `#4ADE80`; quiz verdicts `--color-correct` and `--color-wrong`. (The token is `correct`, not `right`: a colour named `right` would make Tailwind's `text-right` also set a colour.) `--ease-expo` for reveals. A static SVG-noise grain (`.grain`, 5% with screen blend) sits over every page. `.glow-pool` is the only way colour appears: a blurred pool of `--accent` behind an object. The base app's `.tile`, `.chip` and `.accent-*` classes are gone: every screen is now borderless.

## Pieces (`src/components/keynote/`, `src/components/today/`)

- `geometry.ts`: the line drawings as SVG paths in a 360×200 box. `sparkDrawing(lesson)` draws the day's concept: for a Fourier lesson its partial sum (four terms) as the filament with each harmonic as a fainter thread behind it; for a lesson with a plot, that plot's points; else a sine. Globe (Wider), radio arcs (Signal), spark gap (Founder), dial ring (Level Up), an LED (the completion reward) and `≈` (analogy).
- `Luminous`: renders a drawing as two layers, a dim silhouette and the lit object (blurred halo, glowing stroke, near-white core). Only the lit layer's opacity animates: by CSS (`power-on`) or by a motion value (scroll).
- `WordLight`: word-by-word lighting from 30% to full, CSS only, with the whole sentence in an `sr-only` copy.
- `RollingNumber`: digits roll into place when half in view (own IntersectionObserver hook; immediate without one).
- `launch.tsx`: the shared-element move (see [Launch](#launch)).
- `stage.tsx`: what every screen beyond Today shares: `ScreenTop` (back control and the one eyebrow), `Stated` (a statement with its launch full stop, the text in its own span), `TwoTone`, `Rail` (the luminous rail as a progressbar), and the class strings `PILL_INK` (Today's Start pill), `PILL_FROST` (the lesson's Back key), `TEXT_BUTTON`, `FIELD`.
- `icons.tsx`: the one line-icon set (24px grid, 1.5 stroke). No emoji is used as an icon anywhere.
- `useScrollLight.ts`: lit from darkness tied to scroll (Today's chapters, Signal's stories).
- `starfield.ts`: the Map's sky (sunflower spiral of course constellations, seeded random walks) and `constellationShape(courseId, count, columns)`: each course's own shape for its row of 44px tap cells, a seeded self-avoiding walk (no crossing diagonals, empty rows trimmed, stars nudged off centre), tested in `starfield.test.ts`.
- `words.ts`: `countWord` ("Five stories") and `longDay`.
- `geometry.ts` also has `logicDrawing(lit, steps)` (Quests and the Level Up object: a logic analyser's three channels, one step lit per quest done, a trigger cursor at the edge of the capture), `opAmpDrawing()` (Ideas: an op-amp with its feedback resistor, a small wave in and a large one out) and `smoothPath(points)` (a monotone cubic through stored points, Catmull–Rom otherwise; view only).
- `Filament.tsx`: the one trace renderer inside an SVG (halo, softened stroke, near-white core, the same layers as `Luminous`). Lesson plots and every widget trace use it, so plots and Today's hero are drawn by one hand.
- `useOffscreen`: pauses CSS loops (`.breathe`) off-screen.
- Today: `SparkHero` (the launch block and the link into the lesson), `Stats` (streak, topics lit, minutes; zeros in white like any figure, the same noun labels always, and one quiet line under the row invites the first step), `Chapter` (scroll-lit object + statement; alternating sides), `StartPill` (sticky to the bottom above the tab bar), `UnlockFlood` (the post-passcode glow, once), `DoneMark`.

## Today

One screen holds the eyebrow (weekday, Spark, course), the object, the 46–62px statement, `4 min · 8 cards`, the stats row and the sticky "Start · 4 min" pill; the first screen block is sized to end just above the pill. Below: four chapters and "Past drops", about one more thumb-scroll. Not-ready: an unlit object, "Today's drop isn't ready yet." and Generate now. Failed sections: a "Some of today's drop didn't build" line with Try again on top; a failed section reads "Unavailable today" with its object unlit. `page.tsx` now also passes `lit` (topics marked done in progress).

## Lesson player

Full-bleed black, no card edges, a 16px margin. Top: close, the eyebrow (section and course, left-aligned), `01/08` in mono. Bottom: Back and the pill, with a thin luminous rail just above the pill as the progress. The pill arrives reading "Start · 4 min", becomes the quiet "Next" key, and turns solid on the last card as "Done". The rail (`progressbar`) is a sibling of the button, so the button's name stays its label.

- Hook: the Spark object (arriving from Today) and the sentence lighting word by word.
- Idea (signature): `FormulaStage`. The formula alone, large and centred; each tap lights one term with a grey caption on a hairline leader; the last step lights all of it and brings up the title and Hebrew gloss. `formula-steps.ts` splits the TeX at its top level (`splitFormula`), cuts the card's sentence into pieces (`splitPieces`) and pairs each piece with the terms its words name (`planSteps`: "sum" → Σ, "height" → the coefficients, "signal" → the left-hand side, "frequency/harmonic" → the sines). Captions are verbatim card text; a piece that names nothing leaves the formula softly lit. When the left-hand side sits on its own line, its caption goes above so the leader never crosses the formula. The stage is a `role="button"` div so a swipe from it still turns the card; Enter and Space step it.
- Analogy: a luminous `≈` and a two-tone sentence. Visual: plots as light traces with two x ticks and a labelled dot at the peak, drawn in once. Quiz: borderless lines, the others fall to 30%, the verdict ("Correct." / "Not quite.") takes the question's place over a flare. Real world: a horizon of light, bottom-anchored statement. Go deeper: ruled rows with line icons.
- Completion: an LED turns to face him and lights; "Lesson done.", the streak, "Back to Today".

## Widgets

Shared parts restyled: borderless frame, frameless `Chart` (graticule dots, one baseline, mono ticks), filament traces, text segmented control with a lit dot, the luminous rail with the value above it (display size with `big`). Fourier series also draws the first five harmonics as threads and a spectrum of light lines under the wave (lit for the terms in the sum, dark stubs for the rest).

## Passcode

Frosted round keys with thin numerals and letter legends, six dots over a breathing gold glow that swells while the code is checked. A full code leaves a timestamp so Today can flood once.

## Preview

`npx tsx scripts/preview-shots.ts 4102 preview` copies `.data/` aside and puts it back at the end, then captures: the passcode states; Today, its intro, scroll strip and sample values; the launch on a normal and a slow connection (and checks it landed); every lesson card and the signature steps (and checks the formula did not change size after paint); every new screen at 390 with its reveal as frames; the repair, not-ready, empty, answered, teardown, error, loading, offline, not-found and install-hint states; Today, Map, Quests, Settings and a lesson card at 768, 1280 and 1920; every screen at 320 for overflow and under reduced motion; and a keyboard-only walkthrough (passcode → Today → Start → every card → Done → Map → a topic sheet) that reports focus stops without a visible ring. Sample values: see `REPORT-full.md`.

## The full build (phase 7)

Every screen now speaks the same language as Today and the lesson: a `ScreenTop` (back control, one grey eyebrow), a section object lit from darkness over its glow pool, a statement set large with its full stop, two-tone sentences, the white pill for the one main action and the frosted pill for the rest, borderless sections separated by darkness and a hairline. One reveal per screen. From 1024px each screen is a sticky "stage" column (object, statement, numbers) beside its scrolling content; the tab bar becomes a floating pill.

- **Signal:** the radio mast, "What moved in tech" (34px) over "Five stories today, and why each one matters to you", then each story as a slide: its number in ice-cyan, tag and source small, the headline large, what happened (white) and why it matters (grey) as one sentence, "Read at <source>". Reveal: each story lit from darkness as it scrolls up (`useScrollLight`, floor 0.28).
- **Founder:** the spark gap, the problem's name as a statement, the scenario two-tone, an ember filament, the question large; the answer box beside it on desktop. Reveal: the pushback lights word by word (`WordLight`). Already answered, the teardown variant (company as statement, "Start the teardown").
- **Map:** the degree as a night sky (`Sky`): every course a constellation on a sunflower spiral, this semester at the bright heart, lit stars in their group's light; the rolling "N of 395 lit" counter. Groups are ruled rows with a light dot, `lit of total` and a hairline rail; each course is a constellation of 44px star cells snaking in teaching order, joined by lines that light when both ends are lit. Star states by size and light (dim point, half, lit, slow-pulsing dashed ring). The sheet keeps every behaviour. Reveal: the sky powers on group by group.
- **Quests:** a logic analyser (`logicDrawing`) lit one step per quest done, swept in step by step, the rolling count, the resume lines (green LED bullets, Copy all), filters as text with a lit dot, quests as ruled chapters with a status pill whose LED goes dark, half, lit. Reward: the pill flares, the card pops, a toast.
- **Ideas:** an op-amp with feedback (`opAmpDrawing`), unlit when the notebook is empty; the count as a figure; ideas as ruled entries with pushback on an ember filament. Reveal: new pushback lights word by word.
- **Settings:** calm: plain section titles, LED tick boxes, the widget slider for markers, spending as a rolling number over a rail, today's drop as four lights, a luminous switch.
- **Archive:** dated statements (mono date column, Spark title large, Wider World grey); a past day reuses `DropTiles`.
- **System:** loading as dim silhouettes, the error boundary's arcing spark gap, a "No signal." not-found page, the worker's offline page in the same voice, the install hint as a ruled line.

## Launch

`launch.tsx`. Tapping Start (or the hero) hands the object to `LaunchLayer`, mounted in the signed-in layout so it survives the route change. A copy of the object is held on a fixed layer exactly where it was while Today dims to black behind it, for as long as the lesson takes to load. When the hook card mounts it reports where its object sits and hides its own; the copy flies there (one transform, 700ms expo-out), the lesson's controls come up around it, and the real object takes over already lit. No time window: it is driven by the card arriving, so it plays every time. Opened any other way (reload, Map, archive) the card powers its object on as before. Abandoned (another route, or 12s without a card) the copy fades. Reduced motion: nothing travels; the object cross-fades in place. `scripts/launch-check.ts` checks it on a fast and a 1.2s-latency connection.

## Icons

`node scripts/make-icons.mjs` draws the gold summed-sine filament (three odd harmonics, symmetric) on `#000`: each pixel's distance to the curve gives the white-hot core and the gold stroke, and a Gaussian blur of the line the glow. No dependency; PNG via `node:zlib`. 192, 512 (rounded), maskable 512 (full bleed, inside the safe zone), 180 apple-touch (full bleed), favicon (2 harmonics so it reads at 48px).

## Production-readiness review (2026-11-26)

Run and logged in [review](review.md). What it changed in the design system:

- **Focus.** The default ring (`:focus-visible`, 2px in the section light) now sits in `@layer base`, so a control's own focus style wins: the slider rings its thumb only, fields show their glow, a stretched link rings its whole row.
- **Unlit digits** use `--color-unlit` (above) instead of `--color-dim`.
- **Quiz:** after answering, the other options fall to 50% (4.9:1), not 30%, so they stay readable.
- **Formula stage** is no longer a `role="button"` (which hid the formula and captions from screen readers). Taps on the stage still step it; the keyboard control is the hint under it ("Tap the formula", "2 of 5", "Tap to replay"), a real 44px button.
- **Go deeper** rows are stretched links: the link is the title (its name is exactly what it says), its `::after` covers the row.
- **`AiLabel`** (`stage.tsx`) is the one "AI-written" label: on every card, under every Ask answer, beside Founder pushback and idea stress-test pushback.
- **Today on a short phone:** the first screen has a fixed height (`100svh − 11.5rem`, floor `min-content`) and the Spark object takes what is left (150–264px box, drawing up to 224px), so the stats never sit under the Start pill.
- **Desktop tab pill:** the bottom 96px of the viewport fade to black under it, so content scrolling beneath sinks into the dark.
- **Map sheet** locks page scroll while open. Group titles are `h2` (wrapping their toggle), so course names (`h3`) have a parent heading. Long Hebrew course names wrap instead of truncating.
- **Hover** on the white pill, the Start pill, the passcode keys and the lesson's Back/Next (hover-capable pointers only).
- **Past day:** the Spark eyebrow drops the weekday (the screen's eyebrow already has the date).
- **Settings:** "Saved" for lecture markers survives the panel's remount (the save state lives in `SettingsView`).

## Polish pass (2026-11-26)

After the [fresh-eyes critique](../../../engineeration/docs/review-fresh-eyes.md); changes and numbers in [review](review.md#polish-pass). What it changed in the system:

- **One margin.** 16px (CSS) at phone size on every screen, the lesson included; the lesson's header is the same top row as everywhere (close control, one left-aligned eyebrow, the card count); its title is the screen's `h1`, visually hidden.
- **One trace.** Lesson plots are smooth filaments (`smoothPath` + `Filament`); widget charts keep only the labels that carry information, at 11–12px.
- **One hue per screen.** The active tab is neutral white on every tab; the Map uses Spark gold only (purple is Wider World's); Settings is gold throughout; Today's stats glow gold.
- **Lesson controls.** Progress is a 2px luminous rail above the pill (with a bright point at the current card), not a fill through "Next"; the slider's focus is a soft halo on its thumb; "Ask about this" is a quiet text control so Done is the one primary action.
- **Objects.** Quests: a logic analyser that lights one step per quest done and sweeps in step by step (`.capture-window`/`.capture-content`, two opposite stepped transforms). Ideas: an op-amp with feedback. Utility titles are 34px without the launch full stop; counts are figures (Map "14", Quests "0 of 25 done", Ideas "2 ideas in the notebook").

