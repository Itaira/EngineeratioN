# Production-readiness review (variation B, Keynote)

Back to [main](main.md). Design: [design-system.md](design-system.md). Run on 2026-11-26 against the production build (`npm run build && npx next start -p 4102`), signed in with a session cookie signed from `SESSION_SECRET` the way `scripts/preview-shots.ts` does it, with the sample drop in `.data/` (put back after every run, so it now holds only `drop:2026-11-26`). The checklist is `building-client-websites/references/review-checklist.md`, applied to a private single-user app: SEO, structured data, sitemaps and legal pages are out of scope on purpose ([compliance](../../../engineeration/docs/compliance.md), [architecture](../../../engineeration/docs/architecture.md)).

The review scripts (Puppeteer and axe-core harnesses) were kept outside the repo; the only tooling added here is `axe-core` as a dev dependency. Lighthouse 12.8.2 was run with `npx` (13.x needs Node 22.19; this machine has 22.6).

## Summary

| Check | Before | After |
|---|---|---|
| axe (WCAG 2.0/2.1/2.2 A+AA and best practice), 21 states × 2 widths | 28 violations, 47 nodes | **0** |
| Horizontal overflow, 14 screens × 5 widths | none | none |
| Today's first screen fits above the Start pill at 320×640 and 375×667 | stats covered | fits (17px clear) |
| Focus stops without a visible ring | 0 of 247 | 0 of 247 |
| Form, Ask and sheet checks (scripted) | 19 of 21 | **21 of 21** |
| Reduced motion, every screen | 30 of 30 | 30 of 30 |
| Third-party request hosts | none | none (`localhost:4102`, `data:` only) |
| Broken internal links | none | none |
| `npm test` / `tsc` / `lint` / `build` | clean | clean (742 tests) |

Lighthouse on the final build: Accessibility 100 and Best Practices 100 on all six runs; Performance 100 on desktop and 97 / 94 / 89 on mobile for login / Today / lesson (the lesson ranges 89–91 across runs). SEO 54 is the deliberate `noindex`. Details in [section 4](#4-performance).

## 1. See it

**Run.** Every screen at 320×640, 375, 768, 1280 and 1920: `/login`, `/`, `/lesson/<date>/spark` (all eight cards, the quiz before and after answering), `/lesson/<date>/wider` (all eight), `/signal/<date>`, `/founder/<date>`, `/map`, `/quests`, `/ideas`, `/settings`, `/archive`, `/archive/<date>`, `/no-such-page` and `/dev/widgets`. Each screen captured at rest and then a viewport at a time down the page (full-page captures misplace fixed bars and leave scroll-lit content dark), about 500 images, all looked at as contact sheets. A script checked every screen and card for page overflow, text running off the viewport, and clipped or truncated text.

**Found and fixed.**
- **Start pill over the stats (builder's item), worse than reported.** It covered the stats on every phone shorter than about 780px, not only 320×640: at 375×667 (iPhone SE/8) the pill sat over the numbers and the tab bar over their labels. The first screen now has a fixed height (`100svh − 11.5rem`, never less than its content) and the Spark object takes what is left (a 150–264px box, the drawing up to 224px), so the statement, stats and pill always fit. Measured: stats end at 485 / 511px with the pill at 502 / 529px (320×640 / 375×667); 390×844 is unchanged (object 224px, stats end 688, pill 706). Long titles shrink the object, not the gap.
- **Past day showed its date twice (builder's item).** `/archive/<date>` had "Past drop · Thursday 26 November" and "Thursday · Spark · …". The Spark eyebrow now drops the weekday there (`DropTiles showDay={false}`).
- **Floating tab pill at 1280×800 (builder's item).** Content was never unreachable (`lg:pb-32` lets the last chapter and "Past drops" scroll clear of it: page 1080px tall in an 800px viewport), but at rest a line of text showed through the translucent pill and the Level Up chapter sat half under it. The bottom 96px of the viewport now fade to black under the pill (desktop only, `pointer-events: none`), so content sinks into the dark as it reaches the pill. The Start pill and Today's stats stay above the fade.
- **Hebrew course name truncated at 320** ("פיסיקה קוונטית של אטומים ומצב מוצק" cut with an ellipsis on the Map). It now wraps.

**Checked, no defect.** At 320×640 the answered quiz's explanation runs past the card's bottom edge, but the card body is its own scroller (557px of content in 458px), so it scrolls into view. The progress light on the lesson pill passes behind the "Next" label at mid-lesson; the label stays on top and legible.

## 2. Interaction and states

**Run.** A Tab walk through every screen (and the lesson's idea, widget, quiz and last cards) at 390 and 1280 that records each stop's focus indicator, target size and press feedback, plus a hover pass at 1280 that compares computed styles before and after hovering. Scripted forms with the request aborted in the browser to simulate a server error (no app code touched). The Map sheet by keyboard. Reduced motion emulated on every screen. The motion plan checked frame by frame. The project's own `scripts/preview-shots.ts` (keyboard walkthrough and the system states) and `scripts/launch-check.ts`.

**Forms and states (21 checks, all pass after fixes):**

| Flow | Validation | Pending | Success | Error, data kept |
|---|---|---|---|---|
| New idea | Save disabled until there is a title | spinner | listed, count "One idea." | "Couldn't save. Try again.", title kept |
| Founder answer | Get pushback disabled when empty; counter `42/1000` | "Thinking…" | "No API key is set yet" (expected without a key) | "Couldn't get pushback just now. Your answer is still here", answer kept |
| Settings, markers / courses / semester | Save disabled until something changes | spinner | "Saved" | "Couldn't save. Try again." |
| Ask (last card) | Ask disabled when empty | "Thinking…" | "No API key is set yet" | "Couldn't get an answer…", question kept |

- **Fixed: "Saved" never showed for lecture markers.** Saving a marker changes `markerSetOn`, which is part of the panel's `key`, so the panel remounted and lost its "Saved" state. The unit test passed only because its mock never changes props. The save state now lives in `SettingsView` and survives the remount (presentation only; what is saved is unchanged).
- **Map topic sheet:** opens on Enter with focus on Close; Tab and Shift+Tab stay inside (12 of 12 stops); Escape closes and focus returns to the star; tapping the backdrop closes. **Fixed: no scroll lock.** A wheel over the backdrop scrolled the map 600px behind the open sheet. The page is now locked (`overflow: hidden` on `<html>` while open, restored on close).
- **Focus visible:** 247 unique stops, all with a visible indicator. **Fixed:** the global `:focus-visible` rule was unlayered, so it beat every component's own focus style: the slider showed a box round the whole track as well as its thumb ring, and fields showed an outline on top of their glow. It now sits in `@layer base`.
- **Hover:** at the first pass 62 controls had no hover change at 1280. **Fixed** for the white pill (`PILL_INK`), the Start pill, the passcode keys and the lesson's Back and Next/Done (hover-capable pointers only). Of the 36 left: the active tab and the selected segment/filter (current state, by design), `<label>` elements, the go-deeper rows (a false negative: their arrow is a sibling of the link and does move) and the large content-block links (Today's chapters, the hero, archive rows), which get only the pointer cursor (a known gap, below).
- **Active:** every control has press feedback (`press` scale, native control, or `active:`), except the Today and past-day hero links (the whole launch block); the formula's new control got `press`.
- **Disabled:** Save, Get pushback, Ask, Back on the first card and Next before the quiz is answered all look disabled (35–50%) and are inert.
- **Empty, loading, error, not found:** empty Ideas ("No ideas yet."), quests filters with nothing in them, the loading silhouettes (seen at 80ms on a 4×-throttled load), the error boundary, the offline page and the "No signal." 404 are all captured by the preview script (results below).
- **Reduced motion:** on all 14 screens, 150ms after load there is no running animation and no visible text below full brightness, and on Today and Signal the scroll-lit content is lit without being scrolled into place (30 of 30 checks).
- **Motion plan, all six present:** (1) lit from darkness: the Spark object `power-on`, chapters and stories scroll-lit; (2) the statement lights word by word (7 words); (3) rolling stats: with a sample streak the row reads 07 / 05 / 4 after rolling (frames at 80, 300, 700, 1300, 2400ms); (4) the launch: `launch-check.ts` lands on a fast and a 1.2s-latency connection with no curtain left behind; (5) the pill: "Start · 4 min" → "Next" → "Done"; (6) the glow flood after the passcode. The sample streak was written to `.data/` for that capture only and removed.

## 3. Accessibility

**axe-core 4.14.1**, injected with Puppeteer, tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice`, signed in, at 390×844 and 1280×800, after the screen's reveal has settled (Today and Signal also scrolled to the bottom). States: every screen, the lesson's idea card before and after stepping the formula, the widget card, the answered quiz, the last card with Ask open, and the Map with its sheet open. Count is violations / nodes.

| Screen | 390 before | 390 after | 1280 before | 1280 after | Rules (before) |
|---|---|---|---|---|---|
| login | 1 / 8 | 0 / 0 | 1 / 8 | 0 / 0 | label-content-name-mismatch |
| today | 2 / 3 | 0 / 0 | 2 / 2 | 0 / 0 | color-contrast, page-has-heading-one |
| lesson (hook) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| lesson: idea | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | label-content-name-mismatch |
| lesson: idea, stepped to the end | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | label-content-name-mismatch |
| lesson: widget | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | heading-order |
| lesson: quiz answered | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| lesson: go deeper | 1 / 2 | 0 / 0 | 1 / 2 | 0 / 0 | label-content-name-mismatch |
| lesson: Ask open | 1 / 2 | 0 / 0 | 1 / 2 | 0 / 0 | label-content-name-mismatch |
| wider | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| signal | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| founder | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| map | 2 / 2 | 0 / 0 | 2 / 2 | 0 / 0 | color-contrast, heading-order |
| map: sheet open | 2 / 2 | 0 / 0 | 2 / 2 | 0 / 0 | color-contrast, heading-order |
| quests | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | color-contrast |
| ideas | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| settings | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| archive | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| archive day | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| not found | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | none |
| widget gallery | 1 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | heading-order |
| **Total** | | | | | **28 / 47 → 0 / 0** |

**Fixes.**
- **Passcode keys** had `aria-label="2"` while showing "2 ABC". The label is gone; the name comes from the digit (the letters were already hidden), still exactly "2".
- **The formula stage** was a `role="button"` div named "Light the next part of the formula". Beyond the label mismatch, a button's content is presentational, so the formula and its captions (the card's sentence) were hidden from screen readers. The stage is now a plain tappable div (taps and swipes behave as before); the keyboard control is the hint under it, now a real 44px button whose visible text starts its name ("Tap the formula: light its first part", "2 of 5 parts lit: …", "Tap to replay: …").
- **Go-deeper links** were named by `aria-label` while also showing "YouTube search". Each row is now a stretched link: the link is the title (name exactly the label, as the tests expect), its `::after` covers the row (still one 72px target), the focus ring is drawn round the row, and "YouTube search, opens in a new tab" stays as its description.
- **Headings:** Today had no `h1` (now a visually hidden "Today", as the Map already had); the widget title went `h3` → `h2`; the Map's group toggles are wrapped in `h2`, so course names (`h3`) sit under one.
- **Unlit digits:** the zero streak, "00 of 25 done" and "000 of 395 lit" were `#3A3A3C` (1.85:1). New token `--color-unlit #636366` (3.51:1, large text needs 3:1): still reads as an unlit silhouette next to a lit number, now legible.

**Contrast of the grey styles against black** (every text element on every screen and lesson card, colour × the opacity of every ancestor, composited over the backgrounds behind it):

| Style | Where | Ratio | Verdict |
|---|---|---|---|
| `mute #86868B` | eyebrows, the quiet half of two-tone sentences, labels, captions, 10–33px | 5.80:1 on black, 5.43:1 on the sheet's `#0B0B0C` | passes 4.5:1 |
| `unlit #636366` (new) | zero digits, 44–104px | 3.51:1 | passes 3:1 (large) |
| ink at 50% | Settings' Save while idle, the faded quiz options (new) | 4.89–4.93:1 | passes |
| placeholders | fields (`placeholder:text-mute`, was `mute/70`) | about 5.2:1 on the field, was about 3:1 | **fixed** |
| "Unavailable" in the archive | a failed section (`text-mute italic`, was `mute/70`) | 5.80:1, was 3.24:1 | **fixed** |
| quiz options after answering | the options not chosen | 4.93:1, was 2.35:1 at 30% | **fixed** (now 50%, the lowest that passes) |
| scroll-lit stories, Signal | stories below the fold before they scroll up (floor 28–31%) | 1.4–2.5:1 | transient: each reaches full brightness by the time its top is 62% up the screen (checked scrolled at 390 and 1280), and is fully lit under reduced motion |
| word-by-word lighting | hook and Today statements during the first ~0.8s (30% → 100%) | transient | motion state; full brightness at rest and under reduced motion |
| quiz letters B, C after answering | `aria-hidden` option letters at 50% | 2.13:1 | left: decorative enumerators; the option text beside them passes |
| disabled controls | Next before the quiz is answered (35%), Get pushback (50%) | 2.85–3.91:1 | exempt (inactive controls, WCAG 1.4.3) |

**Targets.** Every control is at least 24×24 and the primary ones at least 44: tabs 94×64, pills 54px tall, Back/Close 44–54px, Map stars 44×44 cells, segmented options 44px rows, quiz options 60px rows, go-deeper rows 72px, the new formula control 111×44. The only small hits are the sr-only radio inputs and the 20px LED check boxes, each inside a full-row `<label>` of 44px or more, which is the real target.

**Mixed direction.** Every Hebrew run checked on the idea card (טור פורייה) and the Map (five course names): `lang="he"`, `direction: rtl`, `unicode-bidi: isolate`, rendered in IBM Plex Sans Hebrew. The formula stays `dir="ltr"`.

## 4. Performance

**Lighthouse 12.8.2** against the production build, mobile default and `--preset=desktop`; signed-in pages with the session cookie in `--extra-headers`.

| Page | Mode | Performance | Accessibility | Best Practices | FCP | LCP (simulated) | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/login` | mobile | 97 | 100 | 100 | 0.9 s | 2.7 s | 40 ms | 0 |
| `/login` | desktop | 100 | 100 | 100 | 0.2 s | 0.6 s | 0 ms | 0 |
| `/` (signed in) | mobile | 94 | 100 | 100 | 0.9 s | 3.1 s | 20 ms | 0 |
| `/` (signed in) | desktop | 100 | 100 | 100 | 0.3 s | 0.7 s | 0 ms | 0 |
| `/lesson/2026-11-26/spark` (signed in) | mobile | 89 | 100 | 100 | 1.1 s | 3.8 s | 50 ms | 0 |
| `/lesson/2026-11-26/spark` (signed in) | desktop | 100 | 100 | 100 | 0.3 s | 0.8 s | 0 ms | 0 |

The lesson on mobile varies between runs: 89, 91, 91, 90 and 89 over five runs (median 90).

SEO is 54 everywhere because the app is `noindex` and has no `robots.txt`, on purpose; not pursued. On mobile the observed LCP is 0.1–0.4s (FCP 65–92ms); the simulated 2.7–3.8s comes from Lighthouse's 4× CPU model of the React and `motion` bundles (render delay, no load delay), so the remaining lever is bundle size (Lighthouse: 55–102 KiB unused JS, 13 KiB legacy polyfills), not presentation.

**Layout shift:** CLS 0 in every Lighthouse run. In Puppeteer with a 4× CPU slowdown: Today's intro with the numbers rolling 0.0000, scrolling Today's chapters 0.0000, fonts loading 0 (Geist is preloaded and size-adjusted by `next/font`). Answering the quiz moves the options by 0.028, but only after the tap, which CLS excludes (recorded with `hadRecentInput`).

**Long tasks during the Today intro:** none at normal CPU. At a 4× slowdown, two tasks of 63ms and 91–104ms in the first 270ms (script evaluation and hydration). The intro is CSS opacity and transform, so it keeps running through them, and Start is a plain link that works before hydration. Known gap, below.

## 5. Compliance

- **Fonts self-hosted.** Every `@font-face` in the built CSS points at `/_next/static/media/` (43 WOFF2 files: Geist, Geist Mono, IBM Plex Sans Hebrew subsets, KaTeX). **Request hosts seen by the browser across every Puppeteer run in this review** (all screens, five widths, axe, forms, motion, the preview script): `localhost:4102` and `data:` (the grain SVG). Nothing else.
- **Licences recorded** in [fonts.md](fonts.md): Geist and Geist Mono (Vercel, SIL OFL 1.1), IBM Plex Sans Hebrew (IBM, SIL OFL 1.1), KaTeX's fonts (MIT).
- **"AI-written".** On every lesson card (all 16 Spark and Wider cards checked). **Fixed: missing on AI answers.** The compliance plan (A3) asks for it on answers too, and neither the base app nor the redesign had it. A shared `AiLabel` now sits under each Ask answer (as soon as text streams in), beside Founder pushback and beside each idea's stress-test pushback; `AskBox.test.tsx` now asserts it. Live answers could not be seen (no API key), so the answer label was verified by the unit test and code, the card label in the browser.
- **News** stays headline, one-line summary, source name and "Read at <source>" (`rel="noopener noreferrer"`).
- **Nothing added:** no cookie banner, consent, analytics or tracking code (searched `src` and `package.json`), and no privacy, terms or accessibility-statement route (`src/app` holds only the app's screens).

## 6. Not generic, and content

**Anti-generic audit on the screenshots.** Hero: no badge, no highlighted word, no email field, no dashboard mock, not centred over a blob (the statement is bottom-left beside a line-drawn object). Structure: not the template order; one sentence-case eyebrow per screen; no chip rows; sections differ in height and layout (sticky stage columns on desktop). Visual: Geist is well known (kept, justified in the [direction](../../../engineeration/docs/directions/b.md)); no indigo-pink gradients; glow pools always light an object (kept, justified); frosted keys and pills are the passcode pad the brief asked for, not glass cards; line icons, no tinted squares, no emoji. Copy: no "unlock / seamless / get started"; buttons say what happens ("Start · 4 min", "Get pushback", "Teach me this tomorrow"). Two tells kept, both already justified in the brief. **Not done:** the fresh-eyes subagent check, because this review was to be done without subagents.

**Content.** No lorem ipsum anywhere. Numbers shown are real: 395 topics, $15 budget, 25 quests, lesson minutes. The sample drop's news links point at `example.com` (fixture content). **Sample values** (a 7-day streak, lit topics, sample ideas) exist only in `scripts/preview-shots.ts`, which writes them into the local `.data/` file store for a capture and restores the folder afterwards. No app code contains them, and the deployed app cannot read `.data/`: on Vercel `getStore()` uses Redis or refuses to start. `PREVIEW=1` gates only the widget gallery, unchanged.

## 7. Code health

- `npm test`: 77 files, 742 tests, all pass.
- `npx tsc --noEmit`: clean. `npm run lint`: clean. `npm run build`: clean, no warnings.
- **Console:** no errors or warnings on any screen at any width. The only line logged is Chrome's "Failed to load resource: 404" for the not-found page's own document, which is the correct status. During the error-path tests the aborted requests log `net::ERR_FAILED`, by design.
- **Links:** a crawl of the signed-in app's server HTML from 13 seeds reached 16 URLs, all 200 (the deliberate `/no-such-page` 404s). External links: `example.com` (sample news), YouTube and Google searches (go-deeper, built at runtime).
- **Tests changed:** `AskBox.test.tsx` gained one assertion (the AI label on an answer). No test was weakened; no existing assertion needed changing.
- **Scripts changed:** `scripts/preview-shots.ts` taps the formula through `[data-formula-stage]`, Tabs to "Tap the formula", and counts a ring drawn on `::after` (the go-deeper rows) as visible.

## Project scripts re-run

`npx tsx scripts/preview-shots.ts 4102 <scratch>` on the final build: "No console errors, page errors or horizontal overflow", and all 13 steps of the keyboard-only walkthrough pass (passcode → Today → Start → every card, including the formula control, the widget slider and the quiz → Done → Back to Today → Map → a dim star's sheet → Tab stays inside → Escape returns focus to the star), with "every focus stop showed a visible ring". Its system-state captures were looked at: two ideas, offline, the error boundary, loading silhouettes, Today's repair and not-ready states, an empty archive, a founder answer already given, the teardown and the install hint. `npx tsx scripts/launch-check.ts 4102 <scratch>`: the launch lands on both connections.

## Files changed

`src/app/globals.css` (focus ring in `@layer base`, `--color-unlit`), `src/app/login/passcode-pad.tsx`, `src/app/(app)/archive/page.tsx`, `src/app/(app)/archive/[date]/page.tsx`, `src/components/TodayView.tsx`, `src/components/today/SparkHero.tsx`, `src/components/today/Stats.tsx`, `src/components/today/StartPill.tsx`, `src/components/TabBar.tsx`, `src/components/MapView.tsx`, `src/components/QuestList.tsx`, `src/components/SettingsView.tsx`, `src/components/AskBox.tsx`, `src/components/FounderProblem.tsx`, `src/components/IdeaEditor.tsx`, `src/components/cards/CardPlayer.tsx`, `src/components/cards/CardView.tsx`, `src/components/cards/FormulaStage.tsx`, `src/components/cards/QuizCard.tsx`, `src/components/keynote/stage.tsx` (`AiLabel`, hover on the white pill, placeholder grey), `src/components/widgets/WidgetHost.tsx`, `src/components/AskBox.test.tsx`, `scripts/preview-shots.ts`, `package.json` (`axe-core`). Nothing under `src/lib/`, no Server Action, `src/proxy.ts`, store, AI client or drop builder was touched.

## Known gaps

1. **Simulated mobile LCP 2.7–3.8s** (Performance 89–97 on mobile). Observed LCP is under 0.5s; the simulation charges for the JS bundle under a 4× CPU model. Reducing it means trimming client JavaScript, which is beyond a presentation pass.
2. **Long tasks at 4× CPU** (63ms and ~100ms) during hydration in Today's first 270ms. None at normal speed; the intro is compositor-driven CSS and Start works before hydration.
3. **Hover on large content links** (Today's chapters and hero, archive rows) is the pointer cursor only. A phone-first app; a hover treatment for whole-block links would be a design decision, not a fix.
4. **Answered quiz at 320×640:** the explanation continues below the card's fold with no fade to say so; it scrolls.
5. **The "AI-written" label on live answers** was verified by unit test and code only: there is no API key here.
6. **Fresh-eyes subagent check** of the anti-generic audit not run (no subagents in this review).
7. **Not tested:** a real phone (iOS Safari swipes, `svh`, the scroll lock under touch), 200% text zoom (reflow at 320 is checked), and Windows-style classic scrollbars (locking the page while the sheet is open may shift layout by the scrollbar's width there).

## Polish pass

2026-11-26, after the [fresh-eyes critique](../../../engineeration/docs/review-fresh-eyes.md). Every item under "Changes to make" and "Also from the critique" was done; the three items under "Not changed" were left alone (the passcode pad, prerequisite-based constellations, a "Why?" expander). Presentation only: nothing under `src/lib/`, no Server Action, `src/proxy.ts`, store, AI client or drop builder touched. Design notes in [design-system.md](design-system.md#polish-pass-2026-11-26).

### What changed, item by item

1. **Collisions.**
   - *Widget slider:* the focus indicator is a soft round halo on the thumb (a 6px band of white at 50%, about 4.9:1 against the black round it, inside a glow of the section light), never a box round the row. The big value sits 8px higher, clear of the rail and the halo.
   - *Lesson pill:* progress is a 2px luminous rail just above the pill (lit to the current card, a bright point at its end, no ticks); the pill is a quiet "Next" key with nothing passing through its label. The rail is still the `progressbar`, a sibling of the button.
   - *Quest toast:* docked 16px above the tab bar (`bottom: 5rem + safe area`; 96px above the floating pill from 1024px).
   - *Desktop Today:* chapters are more compact from 1024px (168px floor) and the column starts level with the launch, so at 1280×800 the Level Up chapter ends at 706px, above the floating pill (720px); `lg:pb-32` still lets "Past drops" scroll clear.
2. **One plot renderer.** `Filament` (`src/components/keynote/Filament.tsx`) draws every trace with `Luminous`'s three layers (blurred halo, softened stroke, near-white core). Lesson plots are a smooth curve through the stored points (`smoothPath`: a monotone cubic, so plateaus stay flat and peaks stay at the data; Catmull–Rom if x is not increasing), in the view only. Widget traces use the same filament; the Fourier chart keeps 0, 2π, 4π and its amplitude ticks; labels carrying values and units (dB, Hz, τ) stay.
3. **Less text at once.** Quiz explanation: two tones (first sentence white, the rest grey) at 18px, always shown. Quests: still collapsed by default, now to the title and one line ("4 steps · CV line"), which is the toggle; steps open on tap. Founder: the scenario at 17px in two tones, then the question at 28–34px bold.
4. **One left margin.** 16px (32 device pixels) on every phone screen, the lesson included (was 40). The lesson's header is the same top row as every screen: close, one left-aligned eyebrow ("Spark · Harmonic Analysis"), the card count; the lesson title is the visually hidden `h1`.
5. **Hue discipline.** The active tab is neutral white on all four tabs. The Map uses Spark gold only (every group, the sky, the legend); purple appears only where Wider World is. Settings is gold throughout (sliders, LEDs, Saved). Today's stats glow gold.
6. **Objects and titles.** Quests: a logic analyser (`logicDrawing`): three channels, one step lit per quest done, the rest waiting faint, a trigger cursor at the edge, swept in step by step on arrival (two opposite stepped transforms; none under reduced motion). Today's Level Up chapter uses the same object. Ideas: an op-amp with its feedback resistor (`opAmpDrawing`), a small wave in and a large one out (the stress-test as feedback); unlit while empty. Titles: Settings and Past drops are 34px without the full stop; Signal's "Five stories." became "What moved in tech" (34px) over "Five stories today, and why each one matters to you"; Ideas' "Two ideas." became a figure ("2 ideas in the notebook"). Kept: Today's statement, "No signal.", and the Founder problem and teardown names, which are statements, not count headlines.
7. **Map.** Each course's constellation is its own shape: `constellationShape(courseId, count, columns)` in `starfield.ts`, a seeded self-avoiding walk through 44px cells (no crossing diagonals, empty rows trimmed, stars nudged off centre); the whole cell is the target. Unit tests: same id same shape, all 45 courses different, one star per topic inside its box, each a step from the last, no two closer than 20px. Unlit stars are `#6E6E73` (4.1:1), 6px in the rows and about 3px in the sky (were 7px at 38% and about 2px at 15–38%). The count reads "14", not "014", and "0" in white with no topics lit.
8. **Today's stats.** Zeros are white figures like the rest; the labels are always "day streak", "topics lit", "min today"; one quiet line under the row invites the first step ("Finish today's Spark to light your first topic."). The chapters start below the first viewport, so nothing is cut off under the tab bar. The object's floor went from 150 to 120px so the extra line still fits: at 320×640 and 375×667 the row ends 18px above the Start pill (484/502, 511/529); 390×844 unchanged (688/706).

**Also from the critique.**
- *Idea card:* the pill's ticks are gone; the card count and the step dots stay.
- *Formula:* fitted with a 12px margin each side; it splits onto two lines only below 21px, so at 390 it is one line ("f(t) =" no longer wraps alone).
- *Small or faint text:* plot ticks 9 → 11px and labels 10 → 12px (viewBox units, about 12–14px rendered at 390); widget ticks and the spectrum 9 → 11; quiz letters 12 → 14px, and after answering only the option text fades (to ink at 50%, 4.9:1), the letter keeps `mute` (5.8:1); unlit stars as above.
- *Go deeper:* no heading; each link is a large two-tone line (the title white, "on YouTube" / "on the web" grey) with a lit arrow, one stretched target per row; "Ask about this" is a quiet text control, so Done is the one primary action.
- *Tab bar mid-page in full-page captures:* only a capture artifact. The bar is `position: fixed`; Puppeteer's full-page capture keeps fixed elements where they sat in the first viewport (Founder at 390: page 1085px, bar drawn at 780–844px). Scrolled through Today, Founder, Settings, Quests and the Map at 390 and 1280 (0, 33, 66 and 100%), the bar's bottom is always 0px from the viewport's bottom (24px for the floating pill).

### Re-run

Against the production build on port 4102, signed in with the sample drop.

| Check | Result |
|---|---|
| axe 4.14.1 (same harness and tags as section 3), every screen and lesson state at 390 and 1280 | **0 violations, 0 nodes** across 42 checks |
| Horizontal overflow and clipped text, 14 screens (and every lesson card) × 320, 375, 768, 1280, 1920 | none (70 of 70 screens ok) |
| Console | clean: only the not-found page's own 404, as before; 0 page errors, 0 failed requests; hosts `localhost:4102` and `data:` |
| `scripts/preview-shots.ts 4102 preview` | "No console errors, page errors or horizontal overflow"; keyboard walkthrough 13 of 13, every focus stop with a visible ring; formula size stable after paint; launch landed |
| Today's first screen at 320×640 / 375×667 / 390×844 | stats end 18 / 18 / 18px above the Start pill; chapters start below the fold |
| Tab bar while scrolling (5 screens × 2 widths × 4 positions) | always at the viewport's bottom (0px; 24px for the desktop pill) |
| `npm test` | 78 files, 749 tests, all pass (new: `geometry.test.ts`, the `constellationShape` cases) |
| `npx tsc --noEmit` / `npm run lint` / `npm run build` | clean, no warnings |

**Tests changed (presentation only).** `CardPlayer.test.tsx`: the plot is now a path, so it counts the trace's 60 nodes (one per stored point) instead of a polyline's 60 points. `WidgetHost.test.tsx`: the 2000-sample Fourier sum is read from the lit trace's path instead of a polyline. `starfield.test.ts`: the snake-row cases (`cellOf`, `cellDrift`, both removed) became the `constellationShape` cases. No behaviour test was changed.

**Files changed.** `src/app/globals.css` (slider focus halo, unlit star, capture sweep), `src/app/(app)/settings/page.tsx`, `src/app/(app)/archive/page.tsx`, `src/app/(app)/signal/[date]/page.tsx`, `src/components/TabBar.tsx`, `src/components/TodayView.tsx`, `src/components/today/{Stats,SparkHero,Chapter}.tsx`, `src/components/cards/{CardPlayer,CardView,QuizCard,FormulaStage}.tsx`, `src/components/AskBox.tsx`, `src/components/visuals/Plot.tsx`, `src/components/widgets/{parts,Slider,FourierSeries}.tsx` and the seven other widgets (`Trace`), `src/components/{MapView,QuestList,IdeaEditor,FounderProblem,SettingsView,MorningNotification}.tsx`, `src/components/keynote/{geometry,objects,starfield}.ts`, new `src/components/keynote/Filament.tsx` and `geometry.test.ts`, the three tests above, and a comment in `scripts/preview-shots.ts`.

**Still open.** The answered quiz at 320×640 continues below the card's fold (now a little more, at 18px); it scrolls, with no fade to say so (known gap 4). The widget's slider at 320×640 also sits just below the fold of its card and scrolls into view. The big figures (Map, Quests, Ideas) use Geist Mono like Today's stats, so a lone zero shows the slashed zero.

## Hebrew interface pass (2026-11-26)

Part 2 of the [Hebrew brief](hebrew-brief.md): the whole interface in Hebrew, right to left ([design system](design-system.md#hebrew-right-to-left), [fonts](fonts.md)). Run against the production build on port 4104 with the Hebrew sample drop (`npm run seed`). The harnesses (Puppeteer, axe-core 4.14.1 with the same tags as section 3) were kept outside the repository, as before; their selectors were updated for Hebrew names (`aria-roledescription="כרטיס"`) and the reversed keys.

| Check | Result |
|---|---|
| `npm test` / `tsc --noEmit` / `lint` / `build` | 820 tests pass; clean; clean; no warnings |
| axe, every screen and lesson state at 390 and 1280 | **0 violations, 0 nodes** across 42 checks |
| Horizontal overflow and clipped or off-viewport text, 14 screens and every lesson card × 320, 375, 768, 1280, 1920 | none (140 views) |
| `scripts/preview-shots.ts 4104 preview` | "No console errors, page errors or horizontal overflow"; keyboard walkthrough 14 of 14 with the reversed arrows (Left forward, Right back, Right on the first card stays), every focus stop with a visible ring; the legacy English lesson plays left to right |
| `scripts/launch-check.ts` | the launch lands on a normal and a 1.2s connection |
| Today's first screen, 320×640 to 414×896 | the stats and their line end above the Start pill on every size |
| Console | only the 404 document of the not-found page, which is expected |
| Request hosts | `localhost:4104` and `data:` only |

**Found and fixed during the pass.**

- **The page slid sideways in RTL.** `overflow-x: clip` on `<body>` is handed to the viewport, where it becomes `hidden`: still scrollable by script, scroll anchoring and `scrollIntoView`. In LTR the spill (glows, the Quests capture sweep) is on the left, where a viewport cannot scroll; in RTL the left is the scrollable side, so Quests opened shifted by up to 438px and crept back as the sweep ran. The clip now sits on a wrapper inside `<body>` (`.page-clip`); the page's scroll width stays 390 throughout.
- **`dir="auto"` picked the wrong side** for a Hebrew sentence that starts with a Latin name ("Python למהנדסים: NumPy…", "Intel מכריזה…"). Content blocks now take `dir={dirOf(text)}`, which counts Hebrew against Latin words; inside lesson cards blocks inherit the card area's direction.
- **The SVG chart labels** inherited RTL `text-anchor`; one `svg { direction: ltr }` fixes every chart and plot. Inside those LTR drawings a Hebrew axis label ("זמן אחרי מדרגה של 1 V", "אנרגיה (eV, סקלה לוגריתמית)") came out in the wrong word order, so each axis label's `<text>` now carries `direction={dirOf(label)}`.
- **Leftover English** found by the search: "v out", "|I| / peak" and the compare badge "vs" became "מתח מוצא (V)", "|I| ביחס לשיא" and "מול".
- **A stale Turbopack cache** once built the old CSS; final builds were made from a clean `.next`.
- Smaller: the slider value ("יחידה 2") reads right to left (`dir="auto"`, still LTR for "1 kΩ"); "Copy all" no longer wraps at 320; "AI-written" is a Hebrew sans label that stays RTL on an English card; the headline's size follows the height on short phones so the object keeps its room.

**English left on purpose** (searched on every rendered screen, accessible names, placeholders and titles included): the brand *Engineeration*; *AI* as an acronym ("נכתב ב-AI", headlines); the English gloss after a Hebrew term (*Fourier series*); each course's English name as a quiet line under its Hebrew one on the Map; tool and product names in quests (Git, GitHub, LTspice, KiCad, FPGA, Verilog, UART, MATLAB, Python, NumPy, Matplotlib, Linux, Arduino, STM32, ESP32, LaTeX, PID, Wi-Fi); the news source name (*Sample Wire* in the sample); the keypad's letter legends (ABC … WXYZ, as on any phone keypad); units and symbols in widgets (Hz, kHz, ms, nm, eV, dB, Re, Im, fc, RC, RLC) and the term *aliasing* in its widget's title; and the widget ids shown only in the development gallery.

**Known gaps.** Hebrew generation itself is untried until the first real build (no API key), so the step-through, glosses and RTL layout have been seen on the translated sample drop only; real model text may bring longer Latin runs or punctuation the sample does not have. No real phone yet: the swipe direction and the mirrored switch were checked with emulated touch and scripts, not by hand. The Hebrew face is preloaded on every page, which adds one font file to the first load.
