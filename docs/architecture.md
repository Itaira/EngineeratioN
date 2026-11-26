# Redesign architecture

Phase 5 of the redesign: what every design variation shares. Back to [main](main.md). The app's code structure is in [app UI](app-ui.md); this file only fixes what a redesign may and may not change. Tokens, type and components are set per [direction](directions/a.md).

## Screens (the "sitemap")

| Route | Screen | In the variations? |
|---|---|---|
| `/login` | Passcode pad | **Yes** |
| `/` | Today | **Yes** |
| `/lesson/<date>/<section>` | Lesson card player (Spark, Wider World, founder teardown) | **Yes** (the Spark lesson) |
| `/signal/<date>` | News stories | Full build |
| `/founder/<date>` | Founder teardown link or problem prompt | Full build |
| `/map` | Curriculum map | Full build |
| `/quests` | Quests and resume lines | Full build |
| `/ideas` | Ideas notebook | Full build |
| `/settings` | Settings | Full build |
| `/archive`, `/archive/<date>` | Past drops | Full build |
| loading, error, offline, not found | System screens | Full build |
| `/dev/widgets` | Widget gallery (development only) | **Yes**, restyled, so all eight widgets can be judged |

## The journey that matters

1. He opens the installed app in the morning and enters his passcode.
2. Today tells him in one glance what the Spark is about and how long it takes.
3. One tap starts it. He swipes through 6–9 cards, plays with one widget, answers one quiz.
4. Done: a short reward, his streak moves, and he is back on Today with the other four sections waiting.

A design is judged first on steps 2 to 4. Nothing may add a step before the lesson starts.

## What a variation may change

- Everything visual: colours, type, spacing, shapes, icons, illustration, layout of each screen, the order and grouping of elements on a screen.
- All motion and transitions.
- Microcopy on buttons and labels, in the direction's voice.
- Component structure inside `src/components/` and `src/app/**/page.tsx` markup, `src/app/globals.css`, fonts in `src/app/layout.tsx`.

## What must not change

- **Routes, data and behaviour.** No file under `src/lib/` changes, except presentation-free additions a design needs (for example a pure helper that formats a number). Server Actions, the proxy, the store, the AI client and the drop builder are untouched.
- **Lesson content rules.** The card types and their fields come from the model; a design decides how each is shown, not what it contains. The word caps stay.
- **Every existing capability keeps working:** card navigation by swipe, tap zones, on-screen buttons and arrow keys; the quiz blocking "next" until answered; completion happening once; flagging a card; the "AI-written" label; "Ask about this" on the last card; the repair control on Today when a section failed; the "isn't ready" state and Generate button; the install hint; the tab bar's four destinations and the settings entry.
- **Widget maths.** `src/lib/widgets/math.ts` and the parameter ranges in `registry.ts` are fixed. A design may replace how a parameter is controlled (a fader, a rail, a handle on the curve) as long as the same parameters with the same ranges stay reachable, including by keyboard.
- **Mixed-direction text.** Hebrew glosses and inline Hebrew keep rendering correctly (`Bidi`, `dir`, `lang`).
- **The existing tests keep passing,** adjusted only where they assert presentation (a class name, a label's wording) that the design deliberately changed. Tests of behaviour are not weakened.

## Content to design with

Use the real sample drop (`src/test/fixtures/sample-drop.ts`, loaded by `npm run seed`). It is the only content a variation shows.

- **Spark:** "Every wave is a stack of sines", Harmonic Analysis, 4 min, 8 cards: hook; idea "Fourier series" with the Hebrew gloss טור פורייה and the square-wave series formula; a piano-chord analogy; a plot of a four-harmonic square wave; the `fourier-series` widget; a quiz ("Which harmonics does a square wave contain?"); a real-world card; go-deeper links.
- **Wider World:** "The air that feeds half of us" (History).
- **Signal:** five sample stories tagged Chips, AI, Energy and others.
- **Founder:** a "problem to solve" prompt.
- **Level Up:** this week's quest.
- **State to show:** a streak of 0 reads as an invitation, not a zero; the sample progress has no topics lit yet. Where a design needs a non-zero number to show its idea (a rolling streak, a filled shelf), it may display sample values in the variation only, clearly marked in its report.

Never invent lesson content, statistics, testimonials or awards. Component drawings, icons and decorative traces are original work for this app.

## Components every direction must provide

Page shell and tab bar; section tile or module (five sections, plus completed, failed and not-ready states); streak display; primary button and key; the card player frame with progress; a view for each card type (hook, idea with formula and Hebrew gloss, analogy, visual, real-world, quiz, go-deeper); the five visual kinds (plot, blocks, compare, stat, timeline); the widget frame with its controls and readout; the passcode pad with its entered, wrong and success states; system screens.

## Compliance features (from [compliance](compliance.md))

Nothing is legally required for this private single-user app. The redesign still does the following:

- **Fonts are self-hosted** (through `next/font` or files in the repo). No request goes from the browser to a font server. Each font's licence text is kept in `public/fonts/licenses/` or noted in `docs/fonts.md` with its source.
- **"AI-written" stays visible** on lesson cards and AI answers.
- **News stays as headline, one-line summary, source name and link.**
- **No cookie banner, privacy page, terms or accessibility statement** is added.
- **Accessibility as good practice:** WCAG 2.2 AA contrast on black, visible focus, targets of at least 44px (24px minimum for dense secondary controls), `prefers-reduced-motion` honoured, text resizable to 200% without loss, correct Hebrew/English direction.

## Motion and performance budget

- Motion level 3. Animate `transform` and `opacity` only; no layout properties.
- No WebGL, no video, no new animation library beyond `motion` unless a direction's brief names one.
- Loops pause when off-screen and stop under reduced motion.
- The first screen's text renders before any animation finishes; nothing blocks tapping Start.
- No horizontal scroll at 390px; no layout shift when numbers change (`tabular-nums` or fixed-width digits).

## Integrations

None are added. The app keeps calling its existing Server Actions and routes.
