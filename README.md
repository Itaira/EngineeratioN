# EngineeratioN

A phone-first web app that serves a short engineering lesson every morning. Each day's set of lessons, the "drop", has five parts: an Electrical Engineering lesson matched to the courses I'm taking, a general-knowledge lesson, the day's tech news with why it matters, a founder-style problem to think about, and a weekly quest.

The goal was to stay curious about the field outside of exam prep. The lessons are swipeable cards with live graphs, step-by-step formulas and quizzes, not walls of text.

<p align="center">
  <img src=".github/readme/lesson.jpg" alt="Today screen, lesson cards, a formula step-through and a quiz" width="100%">
</p>

## What it does

- **Spark: the daily EE lesson.** Picked from a curriculum of 395 topics across my degree, in teaching order, so it follows what I'm learning that semester. Lessons have a hook, the core idea, an analogy, an interactive visual, a quiz, a real-world use and a "go deeper" link.
- **Formula step-through.** Equations are built up one term at a time with KaTeX, each part explained as it appears.
- **Interactive widgets.** Eight small simulations with sliders: Fourier series, convolution, sampling and aliasing, RC filters, RLC resonance, the complex plane, probability distributions and a particle in a box. A lesson about square waves actually draws the harmonics adding up.
- **Signal: tech news.** Stories pulled from RSS feeds by plain code. The model only picks the five that matter and explains why.
- **Founder Mode.** A small real-world problem each day. You write an answer and get feedback.
- **Map.** Every topic in the degree is a star, and each finished lesson lights one up.
- **Quests, streaks, push notifications, and a Hebrew right-to-left interface.**

<p align="center">
  <img src=".github/readme/sections.jpg" alt="Signal news, Founder Mode and the degree map" width="100%">
</p>

<sub>Screenshots are from the English build. The deployed version is fully in Hebrew.</sub>

## How it works

- **A scheduled job builds the day's drop at 05:00** (Israel time). It calls Claude once per section with strict JSON schemas, validates every lesson with `zod`, then runs a second model pass that fact-checks it. Re-runs are idempotent: a section that already exists is skipped, a failed section doesn't block the others, and each section has a 240-second timeout.
- **A cost ledger with a daily budget.** Every model call is recorded with its token cost, and on-demand generation is gated by that budget. The whole app ran at about $0.15 a day.
- **Storage behind one interface.** The same `Store` runs on files in development, in memory in tests and on Upstash Redis in production, with atomic compare-and-set updates.
- **Passcode gate.** A single-user app, but every Server Action and route handler checks the session, with a lockout after failed attempts.
- **Design.** Three directions were prototyped and compared before building. The chosen one, "Keynote", uses true black, Geist type at extreme sizes and light as the only colour. Accessibility was checked with axe (28 violations down to 0).

## Tech

Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind · Claude API · Upstash Redis · Vercel (Cron, hosting) · Web Push · KaTeX · mathjs · Motion · Vitest

## Run it locally

```bash
cp .env.example .env.local   # fill in what you need
npm install
npm run seed                 # stores a sample drop for today, no API key needed
npm run dev                  # http://localhost:3000
npm test
```

The deployment is currently paused. Documentation starts at [docs/main.md](docs/main.md).
