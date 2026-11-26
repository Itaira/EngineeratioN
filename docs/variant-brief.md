# Variation build instructions (phase 6), shared by A, B and C

You build ONE design variation of an existing, working app. Three agents build A, B and C at the same time; stay inside your own folder. Back to [main](main.md).

## Read first

All paths in this list are under `~/claude-projects/engineeration/`.

1. `docs/brief.md`: the client, his words, the setup choices.
2. `docs/research/inspiration.md`: the ten reference products and the motion inventory (screenshots in `docs/research/shots/`; look at the ones your direction draws on).
3. `docs/architecture.md`: what a variation may and may not change, the journey that matters, the content to design with, the components to provide, the compliance and performance rules. **Binding.**
4. `docs/directions/<x>.md`: YOUR direction. Follow it: the Today layout, type, palette, motion plan, signature moment.
5. `docs/app-ui.md`: how the current interface is built (routes, components, how pages read the store, the card player's navigation rules, the widgets).
6. `~/.claude/skills/building-client-websites/references/motion-and-3d.md`: motion rules (transform and opacity only, reduced motion, performance budget, how to verify motion).
7. `~/.claude/skills/building-client-websites/references/anti-generic.md`: the generic tells to avoid, and the audit to run on your own screenshots.

The current look he is replacing: `/private/tmp/claude-501/-Users-itai-claude-projects-engineeration/c4f7af53-20d0-4414-b9d7-d498f8d3d906/scratchpad/base-preview/` (captured with the same script you will use).

## Setup

- Your folder: `~/claude-projects/engineeration-variants/<x>/`. Create it with `cp -cR ~/claude-projects/engineeration-variants/base ~/claude-projects/engineeration-variants/<x>` (an APFS clone, fast). Work only inside it. Never edit `~/claude-projects/engineeration/` or `base/` or another variation.
- It is Next.js 16.4 + React 19 + Tailwind CSS 4: **read `AGENTS.md` in your folder and the relevant guides under `node_modules/next/dist/docs/` before writing code**; APIs differ from older versions (for example the request-interception file is `src/proxy.ts`, and `cookies()` and `params` are async).
- Already installed: `motion`, `katex`, `puppeteer-core` (for the screenshot script). Local Node is 22.6. You may `npm install` a font package or a small library if your direction truly needs it; no WebGL, no video, no second animation library unless your direction names one.
- Your `.env.local` already holds preview-only values (a test passcode, a preview session secret, `PREVIEW=1`), and `.data/` holds the sample drop for today. Run `npm run seed` again if the date has rolled over. There is no API key: anything that calls the model shows "No API key is set yet", which is fine.
- Fonts must be self-hosted: use `next/font/google` (fetched at build time) or `next/font/local` with files you add under `public/fonts/` or `src/fonts/`. Record each font, its source and its licence in `docs/fonts.md` inside your folder. If a font cannot be fetched, say so and use the closest OFL alternative you can obtain; do not hot-link.

## Scope

Build, at full fidelity, in your direction:

1. **Passcode pad** (`/login`): empty, entering, wrong-code and success states. The test passcode in your `.env.local` has six digits.
2. **Today** (`/`): with the sample drop, including the completed-section, failed-section and "today's drop isn't ready" states (they must still exist and look intentional; they do not all need a screenshot).
3. **The lesson card player** (`/lesson/<date>/spark`): every card type in the sample Spark (hook, idea with the formula and the Hebrew gloss, analogy, plot, the `fourier-series` widget, quiz, real-world, go-deeper), the progress display, navigation, the completion moment, the flag control and the "AI-written" label, and the collapsed "Ask about this" control on the last card.
4. **All eight widgets** restyled through the shared widget frame and controls (`/dev/widgets`). The `fourier-series` one gets your direction's full treatment; the other seven must be consistent with it and fully usable.
5. **The shell they share:** fonts, tokens in `src/app/globals.css`, the tab bar, buttons, icons (no emoji as icons unless your direction justifies it).

Leave every other screen (Signal, Founder, Map, Quests, Ideas, Settings, archive) working. They will inherit your tokens and may look unfinished; do not redesign them now.

Rules that bind you (details in `docs/architecture.md`):

- **Background is true black `#000`,** never navy.
- **Do not change behaviour or data.** No edits under `src/lib/` other than small presentation-free helpers; no changes to Server Actions, `src/proxy.ts`, the store, the AI client or the drop builder. Keep every existing capability of the card player and Today working.
- **Widget maths and parameter ranges are fixed** (`src/lib/widgets/math.ts`, `registry.ts`). You may change how a parameter is controlled, but every parameter stays reachable by touch and by keyboard with the same range.
- **Use the real sample content.** Do not invent lesson content, numbers, quotes or awards. If your idea needs a non-zero number the sample state does not have (a streak, lit topics, a filled shelf), you may show sample values in this variation only and must list them in your report.
- **Motion:** implement your direction's complete motion plan with `transform` and `opacity` only; every moment has its reduced-motion fallback; loops pause off-screen; nothing blocks tapping Start.
- **Accessibility:** AA contrast on black, visible focus, 44px targets, keyboard navigation still works, Hebrew renders in the right direction.
- **No cookie banner, privacy page or terms** (see `docs/compliance.md`: none is required). Keep the "AI-written" label.
- **Tests:** `npm test` must still pass. Update a test only where it asserts presentation you deliberately changed (a class name, a label's wording), never to weaken a behaviour test. `npx tsc --noEmit` and `npm run lint` clean, `npm run build` passes.
- The base copy's widget gallery guard was loosened for previews (`PREVIEW=1`). Leave that file's guard as it is.

## Verify before reporting

1. `npm run build` passes; start it with `npx next start -p <your port>` in the background, **keep its process id, and stop only that process when you are done**. Never kill a process you did not start; if your port is busy, report it rather than freeing it.
2. Capture previews: `npx tsx scripts/preview-shots.ts <your port> preview` (it signs its own session, so nobody types a passcode; it takes phone-size shots of the passcode pad, Today with its intro frames and scroll strip, every lesson card, the widget moved, the quiz answered, a card transition, the widget gallery, reduced motion, and desktop width, and prints console errors and horizontal overflow). Edit the script inside your folder if your design needs different interactions (for example a handle on the curve instead of a range input), and add frames of your **signature moment** in action.
3. **Look at your own screenshots** (open the PNG files and view them). Fix what looks broken, cramped, misaligned or generic, then capture again. Run the anti-generic audit on them and note in your report which tells, if any, you kept and why.
4. The script must report no console errors, no page errors and no horizontal overflow at 390px.
5. Check the reduced-motion shots look intentional.

## Report

Write `REPORT.md` in your folder and reply with the same content (under 350 words): the run command and port; what is built; the signature moment and how it works; the fonts used and where they came from; the list of the most telling preview files (full paths), starting with the three you would show the client first; test, type-check, lint and build results; any sample values you displayed; which generic tells you kept and why; known gaps; anything you cut from the motion plan and why.

Ports: A = 4101, B = 4102, C = 4103.
