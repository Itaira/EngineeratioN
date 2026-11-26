# Known issues and unverified behaviour

Recorded on 2026-11-27 at the end of the build, from the per-task reviews and the final whole-branch review. Nothing here blocks trying the app. Back to [main](main.md).

## Never verified

These need a real phone, a real API key or a real deployment. The [deployment guide](deploy.md) has the steps that check them.

- **Real lessons.** No model call has ever been made. The lesson, fact-check, news, founder and quest prompts are unproven, and so is the live request shape (`fallbacks`, `effort`). The first `npm run drop:generate` with a key is the test.
- **Cost.** The $5–7 a month estimate and the per-drop reserve (`DROP_RESERVE_USD_PER_DAY`) are estimates until the first real week.
- **Phone behaviour.** Finger swiping between cards, slider dragging in iPhone Safari, the layout at true phone width, the question box with the keyboard open, installing to the home screen, offline reading, and the morning notification.
- **Offline lessons.** Today's lesson pages are saved for offline use, but a lesson never opened while online may show without working sliders, because its scripts are not saved in advance.
- **Cloud.** The Redis store's compare-and-set script has only run against a test fake. Which environment variable names the Marketplace store injects, whether Vercel's scheduler sends the bearer secret to the cron route, and the guide's Vercel CLI commands are all unconfirmed.
- **Later-semester topics.** Topic breakdowns outside the five current courses were written from standard course content, not from syllabi.

## Known small issues

**Money and recording**
- The app's spend figure is a lower bound: cancelled answer streams, streams cut at the route's time limit and calls still running when a section times out are not recorded. The Anthropic console is the authority.
- The daily drop is not stopped by the $15 ceiling (by design); it is limited to four builds a day and by the console spend limit.
- Two first submissions of a founder answer sent at the same instant can both be charged.
- An answer stream that ends because it hit its token limit closes as if it finished.

**Daily drop**
- If the weekly quest's generated id matches an existing one, no quest is stored and the next day's build tries again.
- If the bookkeeping after saving a drop throws, the job reports failure although the drop is saved, and that day's notification is not sent.
- A stored drop that no longer matches the schema is treated as missing and rebuilt in full.

**Offline and the service worker**
- With the loading screen in place, an error or not-found page arrives with status 200, so the worker can save an error screen over a good cached page until the next successful online load.
- The worker's warm-up accepts any same-origin page path, not only lesson paths.
- A page being saved at the moment of logout can be written back to the cache after it was cleared.

**Lessons and plots**
- The plot sandbox blocks code escape and the common ways to exhaust memory, but it is a deny-list. An allow-list of permitted functions would be stronger.
- The teardown prompt avoids repeating companies by title only.

**Interface**
- Settings sliders and some icon buttons lack accessible labels; the Map's topic sheet does not trap keyboard focus.
- On touch screens a lit star on the Map shows its title only after you tap through.
- The flag button records flags, but nothing in the app lists them yet (they are in the store under `flags`).
- Some press animations ignore the reduced-motion setting.

**Curriculum and picker**
- A few widgets are attached to topics they fit only loosely (for example the RC filter on an RL topic).
- When the only unserved topics are current-course topics beyond the "I'm about here" marker, the picker repeats an old topic instead.

**Tooling**
- Local Node is 22.6, which pins the test tools to older versions with three development-only audit warnings. Upgrading Node to 22.12 or later allows current versions.
