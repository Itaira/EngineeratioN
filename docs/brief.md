# Redesign brief

Phase 1 of the professional redesign of Engineeration's interface, 2026-11-26. Back to [main](main.md). The product itself is described in the [design](superpowers/specs/2026-11-26-engineeration-design.md); this brief covers only how it looks, moves and feels.

## Client

Itai, the owner and only user: a second-year Electrical Engineering student at Tel Aviv University. He is the client and the audience.

## In his words

Quoted as written. These outrank the designer's taste: every later decision cites them or the research.

About the redesign (2026-11-26):

- How it should feel: "remium, modern, Gadget/tech" (read as premium, modern, gadget/tech).
- "I want a black bacgkroumd, dont like the deep dark navy one."
- "professionaly design this app for me"

About the product, from the start of the project:

- "The main one is to motivate me and hype me to study electrical engineering"
- "make sure its not boring text heavy app."
- On the login: "make is like an iphone lockscreen passcode press"

## Answers to the setup questions

| Question | Answer |
|---|---|
| Motion and design depth | **Expressive** (level 3): smooth, physical-feeling transitions, tiles that react to touch, animated numbers and progress. Must stay fast on a phone. |
| Today screen layout | **Vary across the three designs**; research decides. |
| Market and languages | Israel. English interface, Hebrew only as term glosses inside lessons (mixed-direction text must keep working). Already settled, not asked again. |
| Stack | The existing app: Next.js 16.4, React 19, Tailwind CSS 4, `motion`, KaTeX, deployed on Vercel. Already settled; the redesign does not change framework. |

## What he did not answer (assumptions)

- **Apps or sites he likes or dislikes:** none named. The research picks the references, and the three designs are how he reacts to them.
- **Things that must stay or go:** not stated. Assumed: the phone-style passcode pad stays in concept (he asked for it a day earlier) and may be restyled; the per-section accent colours are open to change; every feature and screen stays.

## Scope

A visual and motion redesign of every screen. No feature, data or behaviour changes.

- **Screens:** passcode pad; Today; lesson card player (hook, idea, analogy, visual, real-world, quiz and go-deeper cards, plus the eight interactive widgets); Signal (news); Founder Mode; Map; Quests; Ideas; Settings; archive and past-day view; loading, error and offline screens.
- **The moment that matters most** (this app's "conversion"): he opens the app in the morning and finishes the Spark lesson. The design is judged by whether that feels like a treat.
- **Phone first.** It is installed to the home screen; a Mac-width window must also look right.

## Fixed constraints

- Background is black, not navy.
- Lessons stay light: the card word caps and "no card that is only a paragraph" rule are product rules, not style choices.
- Widget maths, lesson content and the Hebrew glosses are unchanged.
- Accessibility: WCAG 2.2 AA contrast on black, 44px touch targets, `prefers-reduced-motion` respected, keyboard use on the Mac.
- Performance: no heavier than it is now on a phone; animate `transform` and `opacity` only.
- The live site at https://engineeration.vercel.app does not change until he picks a direction.

## How the skill's phases apply to an app

The process was written for client websites. Adjustments for a private single-user app:

- **Research (phase 2):** ten reference products instead of ten competitor marketing sites, chosen for the feeling "premium, modern, gadget/tech" and for expressive motion.
- **Legal (phase 3):** the app is private, behind a passcode, with one user and no analytics, so most website obligations do not apply. The phase still runs to confirm that and to catch anything that does (third-party fonts, the session cookie, push notifications).
- **Variations (phase 6):** each design is built for the two screens that matter most, Today and the lesson player, plus the passcode pad, using the existing sample drop.

## Environment check

- Node 22.6.0 locally. The skill asks for 22.12 or later for Tailwind 4, but this project already builds and runs Tailwind 4 on 22.6, so no change.
- npm registry reachable; Chrome with the browser tools is available for screenshots and scroll captures.
