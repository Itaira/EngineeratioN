# App UI

The signed-in screens and the visual language every later screen inherits. The owner's one demand on the look: it must not be a boring, text-heavy app; opening it should feel like a treat. So: bold display type, generous spacing, each section owning a colour (a glow, a lit edge, a big emoji badge), subtle entrance and press motion, and no white-box-with-text cards. See [main](main.md) for the overall picture and section 5.1 of the [design](superpowers/specs/2026-11-26-engineeration-design.md) for the Today sketch.

## Routes

| Route | File | What it is |
|---|---|---|
| `/` | `src/app/(app)/page.tsx` | Today. `dynamic = 'force-dynamic'`, `maxDuration = 300` (the "Generate now" action runs under it). |
| `/archive` | `src/app/(app)/archive/page.tsx` | Past drops, newest first: date, Spark title, Wider World title; each row opens `/lesson/<date>/spark`. Empty state when there are none. |
| `/login` | `src/app/login/` | Passcode form ([auth](auth.md)). Outside the `(app)` group, so no tab bar; restyled with the same tokens. |

Links Today already makes to pages that later tasks build: `/lesson/<date>/spark`, `/lesson/<date>/wider` (Task 13), `/signal/<date>`, `/founder/<date>`, `/quests`, `/map`, `/ideas`, `/settings`.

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
| `--radius-card` | `24px` | Every card (`rounded-card`). |
| `--font-display` | Space Grotesk (`next/font`) | Headings, titles, buttons. |
| `--font-sans` | Inter (`next/font`) | Body. |

Accent classes read a per-element `--accent` variable (set with `accentStyle(colour)` from `src/components/sections.ts`):

- `.tile`: the section card. Surface with a radial glow of the accent from the top-right corner, a faint accent ring, a brighter top edge and a coloured drop shadow. `.tile-off` greys it out for a failed section.
- `.accent-text`, `.accent-badge` (tinted square behind a big emoji), `.accent-solid` (filled accent with a glow, for the play button, checks and primary buttons), `.chip` (tinted pill).
- `.rise`: CSS entrance (fade up 18px, 520ms), staggered by an inline `animation-delay`. It is CSS, not `motion`, so tiles are visible even before or without hydration; `backwards` fill so it never holds a transform that would fight the press animation.
- `.wave-drift`: the Spark tile's drifting sine wave.

Motion rules: `motion` does the press (`whileTap` scale 0.97) and hover lift on tiles; CSS `active:scale-*` does the smaller controls. `MotionProvider` sets `MotionConfig reducedMotion="user"`, and `@media (prefers-reduced-motion: reduce)` turns off `.rise` and `.wave-drift` (plus `motion-reduce:` utilities on spinners and transitions). Touch targets are at least 44px.

## Components (`src/components/`)

- `sections.ts`: `SECTIONS` (name, emoji, accent for `spark`, `wider`, `signal`, `founder`, `levelup`) and `accentStyle`. Plain data, so server and client code can import it.
- `TodayView.tsx`: the Today screen, presentational. Props `drop`, `today`, `streak`, `completed` (progress keys `${date}:${section}`) and `generate` (the Server Action, passed in). It imports nothing from the store or the server (only types), so tests render it directly.
- `SectionTile.tsx` (client): one section card, hero (Spark) or grid. `href: null` renders "Unavailable today" and no link. `done` adds a check (`aria-label="Done"`).
- `StreakBadge.tsx`: the flame pill. `streakText`: `N days`, `1 day`, or "Start your streak" at 0.
- `GenerateNowButton.tsx` (client): `useActionState` around the passed action; disabled with a spinner and "Building your drop…" while pending; shows the returned message in a `role="status"` line.
- `TabBar.tsx` (client): fixed four tabs (Today, Map, Quests, Ideas), blurred dark bar, bottom padding `env(safe-area-inset-bottom)`. Active tab in its accent with a top marker and `aria-current="page"`; Today stays active on every screen it opens (lessons, Signal, Founder, archive, settings).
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

## Tests

`src/components/TodayView.test.tsx` (tiles, links, checks, failed sections, streak text, stale and missing drops, pending button), `src/app/actions/drop.test.ts` (session first, no key, lock busy, failure), `src/lib/drop/build-lock.test.ts` (lock and `buildDropLocked`), the cron route test (skips while a fresh lock is held, builds over a stale one, clears the lock when the build throws), `src/app/(app)/archive/page.test.tsx`. `src/test/setup.ts` registers Testing Library's `cleanup` after each test (Vitest globals are off).
