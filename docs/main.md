# Engineeration

A personal daily companion that keeps a second-year TAU Electrical Engineering student excited about engineering: a daily EE lesson, a general-knowledge lesson, tech news, skill and resume quests, and founder prompts.

## Current state

**Planning phase (2026-11-26).** The design is approved. The implementation plan is written and awaiting review. No code exists yet.

## Documents

- [Design](superpowers/specs/2026-11-26-engineeration-design.md): what the app is, why, and the decisions made so far.
- [Implementation plan](superpowers/plans/2026-11-26-engineeration.md): 18 tasks, each with its tests and the interfaces it shares with the others.
- [Curriculum sources](curriculum-sources.md): Itai's current courses with their topics in teaching order, and where the rest of the degree's course list comes from.

## Key decisions

- Web app installed to the phone's home screen, hosted on Vercel. Runs on a Mac from the same build.
- Content written by Claude Sonnet 5.5 at medium effort, generated once a day by a scheduled job.
- News fetched from free feeds by plain code. The model only picks and explains.
- Lessons are swipeable cards with visuals and quizzes, not articles.

## Architecture

Not built yet. See section 7 of the design and the "Architecture" line at the top of the plan.

Planned shape: a scheduled job builds one drop per day (code picks the topic, free feeds supply news, the model writes structured cards, a second call fact-checks) and saves it to a key-value store. Pages read the store. Every model call goes through one module that records cost and enforces the $15 monthly ceiling.
