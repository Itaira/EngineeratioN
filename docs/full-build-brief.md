# Full build instructions (phase 7): the whole app in direction B · Keynote

Itai chose **B · Keynote** on 2026-11-26 ("i like b"). This file tells the builder how to extend the Keynote variation from three screens to the whole app. Back to [main](main.md).

## Read first

1. `~/claude-projects/engineeration/docs/brief.md`: the client's words and constraints.
2. `~/claude-projects/engineeration/docs/architecture.md`: what a redesign may and may not change. **Binding.**
3. `~/claude-projects/engineeration/docs/directions/b.md`: the direction.
4. In the variation folder: `docs/variant-b-keynote.md` (the design system as built), `docs/fonts.md`, `REPORT.md` (what exists and its known gaps), and the screenshots in `preview/` (look at `05-today.png`, `12-signature-step-3.png`, `10-lesson-05-widget-moved.png`, `10-lesson-06-quiz-answered-3.png`, `01-passcode.png` so you know the bar you are extending).
5. `~/claude-projects/engineeration/docs/app-ui.md`: how each screen is built and what it must keep doing.
6. `~/claude-projects/engineeration/docs/research/inspiration.md`, sections "Motion inventory" and "Direction B".
7. `~/.claude/skills/building-client-websites/references/motion-and-3d.md` and `references/anti-generic.md`.

## Where to work

Only in `~/claude-projects/engineeration-variants/b/`. Do not edit the main project, `base/`, or variations `a` and `c`. Your port is **4102**. `.env.local` holds preview-only values and `.data/` holds the sample drop (`npm run seed` if the date has rolled over). There is no API key; anything that calls the model shows "No API key is set yet".

Before writing Next.js code, read `AGENTS.md` in the folder and the relevant pages under `node_modules/next/dist/docs/`.

## Scope

Bring every remaining screen and state to the same fidelity as Today and the lesson player, in the Keynote language: true black, one family at extreme sizes, light as the only colour (a glow pool only ever behind an object), borderless surfaces separated by darkness, cinematic reveals with instant taps, two-tone sentences, numbers that roll.

**Screens**

- **Signal** (`/signal/<date>`): five stories as short statements on a stage, not a list of boxes. Tag and source small and grey, the headline large, the "what" and "why" as a two-tone pair. Ice-cyan light. Each story is lit from darkness as it scrolls in. External links keep `rel="noopener noreferrer"`.
- **Founder** (`/founder/<date>`): the problem as a statement with its question, the answer box, the pushback arriving as lit text, the "already answered" state, and the teardown variant's link to its lesson. Ember light.
- **Map** (`/map`): the degree as a dark starfield. Topics are stars grouped by course into constellations; a done topic glows, a started one is half lit, a requested one pulses slowly, the rest are dim. A rolling "N of 395 lit" counter. Groups keep their collapse behaviour, the per-course `done / total` count, the link from a lit star to its lesson, and the sheet with "Teach me this tomorrow" for a dim one. CSS-only star rendering; it must stay fast with 395 stars.
- **Quests** (`/quests`): quests as short chapters with their status control, the three filters, expandable steps, the reward moment when one is marked done, and the "Resume lines" panel with Copy all. Green light.
- **Ideas** (`/ideas`): the notebook, creating and editing an idea, delete with a second tap, the stress-test with its pause messages, and feedback shown under an idea. Empty state included.
- **Settings** (`/settings`): calm and legible in the same type system. The "Where I am" markers use the luminous rail from the widgets; spending is a big rolling number over a rail; course ticks, semester start, the morning-notification states, "Today's drop" with per-section status, and Log out.
- **Archive** (`/archive`, `/archive/<date>`): past drops as a list of dated statements, and a past day that reuses Today's chapters without the streak or the generate controls.
- **System screens:** the `(app)` loading skeleton (dim silhouettes, not grey boxes), `error.tsx`, a custom not-found page, the service worker's inline offline page in `public/sw.js` (plain HTML: restyle it to black with the same voice; keep the worker's logic and the text-consistency test in step), the install hint, and Today's repair, failed-section and not-ready states.
- **Passcode pad:** confirm the wrong-code and success states feel finished.
- **App icons:** regenerate the PWA icons (192, 512, maskable 512, 180 apple-touch, favicon) on `#000` with a mark from this design (the gold summed-sine wave is the obvious one). No heavy dependency; say how you made them. Manifest name, colours and `appleWebApp` metadata must match. Add `robots: { index: false, follow: false }` to the root metadata: this is a private app.

**Across the app**

- **Icons:** no emoji as icons anywhere. One consistent set of drawn line icons.
- **Desktop.** At 1024px and wider the app must look intentional, not a phone column lost in black. Today, Map, Quests, Ideas and Settings should use the width with a considered layout (for example Today's hero beside its chapters); the lesson player may stay a centred stage. Check 1280 and 1920.
- **Hebrew.** Give Hebrew text a chosen typeface that sits well beside Geist (an OFL Hebrew face through `next/font`, for example IBM Plex Sans Hebrew; say what you chose and why), applied wherever `lang="he"` text is rendered. Record it in `docs/fonts.md`.
- **Carry the signature through.** The idea of light arriving piece by piece (the formula's term-by-term reveal, word-by-word lighting, lit from darkness) should appear in a form that fits on each new screen, without becoming a gimmick: at most one reveal per screen.

**Fix the variation's known gaps**

- The Spark object growing from Today into the first lesson card must be reliable or be replaced. It currently depends on a recorded box and a 4-second window. Make it work every time it is triggered (and fall back cleanly when the lesson is opened another way), or replace it with a transition that always works. Do not ship a transition that only sometimes plays.
- The formula on the idea card shifts on its first frame because it is sized after rendering. Size it before first paint.
- Anything else listed in `REPORT.md` under known gaps.

## Rules

The rules in `~/claude-projects/engineeration/docs/variant-brief.md` under "Scope" still bind you: true black; no behaviour or data changes (nothing under `src/lib/` beyond small presentation-free helpers; no changes to Server Actions, `src/proxy.ts`, the store, the AI client or the drop builder); every existing capability of every screen keeps working; widget maths and ranges fixed; real sample content only, with any sample values confined to preview mode and listed in your report; transform and opacity only; reduced-motion fallbacks; AA contrast, visible focus, 44px targets, keyboard use; self-hosted fonts with licences recorded; no cookie banner or legal pages; the "AI-written" label stays.

`npm test` must pass. Update a test only where it asserts presentation you deliberately changed, never to weaken a behaviour test. `npx tsc --noEmit` and `npm run lint` clean; `npm run build` passes without warnings.

## Verify before reporting

1. Build, start on port 4102 in the background, keep the process id and stop only that process when done. Never kill a process you did not start.
2. Extend `scripts/preview-shots.ts` so it also captures every new screen at phone size (390), plus Today, Map, Quests, Settings and a lesson card at 768, 1280 and 1920, the empty and error states you can reach, and frame strips of each new screen's reveal. It must also check for horizontal overflow at 320px on every screen.
3. Look at every screenshot yourself. Fix what looks broken, cramped, inconsistent with Today, or generic, and capture again.
4. Reduced motion emulated on every screen: still works and looks intentional.
5. Keyboard: script a walkthrough of the main path (passcode → Today → start the lesson → through the cards including the widget and the quiz → Done → Map → a topic sheet) using only the keyboard, and report where focus was not visible or got trapped.
6. The script reports no console errors, no page errors and no overflow.

Leave accessibility tooling (axe), Lighthouse and the fresh-eyes critique to the review phase that follows; do make sure nothing obvious would fail them.

## Report

Reply with (under 400 words): what is built per screen in one line each; how the Spark transition now works; the Hebrew face chosen; how the icons were made; test, type-check, lint and build results; the keyboard walkthrough result; any sample values shown; which generic tells you kept and why; known gaps; and the full paths of the ten most telling new screenshots, best first. Also write the same to `REPORT-full.md` in the folder if you are able to; if the write is refused, the reply is enough.
