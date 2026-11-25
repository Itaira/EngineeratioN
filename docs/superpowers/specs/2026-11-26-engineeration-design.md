# Engineeration — design

Date: 2026-11-26. Status: awaiting approval. Nothing is built yet.

"Itai's call" marks what Itai decided. "Claude's call" marks what Claude filled in and Itai has not explicitly agreed to.

## 1. Intent

A personal daily companion for Itai, a second-year Electrical Engineering student at Tel Aviv University. Its main job is to keep him excited about studying EE, widen his knowledge (engineering and general), and get him thinking like a founder.

Each morning there is a fresh "drop" worth opening on the phone for five to ten minutes. Opening it should feel like a treat, not homework.

## 2. Goals, non-goals, anti-goals

**Goals (all Itai's call)**

1. Motivate and hype him to study EE.
2. A daily EE lesson tied to his syllabus, plus topics the job market wants that courses skip, taught in a fun and creative way.
3. A daily general-knowledge lesson in the same style.
4. Current engineering, tech, science and AI news.
5. Ideas to improve his skills and resume, kept inside the app.
6. Prompts that build entrepreneurial thinking.
7. Visual and interactive. Not text heavy.

**Non-goals (Claude's call)**

- Not exam prep and not a replacement for course material. Lessons build intuition and curiosity.
- Single user. No sign-up, no accounts, no sharing features.
- Not in the App Store.
- English only in version 1. No Hebrew or right-to-left layout.
- The AI does not search the web itself.

**Anti-goals: these make it a failure even if it works**

- Walls of text.
- Feeling like homework, or guilt when a day is missed.
- Generic lessons that ignore what he is actually studying.
- Opening the app in the morning and finding nothing new.
- A surprise bill.

## 3. Constraints

- Phone first. A Mac version later (Itai's call).
- AI model: Claude Sonnet 5.5 (`claude-sonnet-5-5`) at medium effort (Itai's call). Expected cost about $5–7 a month for the daily drop. This is an estimate.
- Monthly cost ceiling: $15 (Itai's call).
- Hosting should cost nothing.
- Itai needs his own Anthropic API key with credit before the first real drop can be generated.

## 4. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **Web app installed to the home screen** (Next.js on Vercel) | One build runs on phone and Mac. Free hosting. API key stays on the server. Slightly less smooth than native. | **Chosen (Claude's call; Itai did not object).** |
| Native app (Expo) | Smoothest feel and native notifications. Still needs a server for the key and the daily job. Mac becomes separate work. A lasting iPhone install needs Apple's $99/year developer account. | Rejected. |
| App with no server, AI called from the phone | Simplest. The API key would sit inside the app and nothing could be prepared overnight. | Rejected. |

**AI and news**

- Itai chose Sonnet 5.5 over the free Gemini tier, for lesson quality.
- News comes from free public feeds fetched by plain code. The model only picks and explains (Claude's call; Itai confirmed he understood it). This avoids the $10 per 1,000 searches fee.

## 5. The experience

### 5.1 Home screen ("Today")

```
┌────────────────────────────────┐
│ 🔥 12 days          Thu 26 Nov │
│                                │
│ ⚡ SPARK · Signals & Systems   │
│ ┌────────────────────────────┐ │
│ │ How your phone hears one   │ │
│ │ voice in a noisy room      │ │
│ │ 4 min · 7 cards        ▶   │ │
│ └────────────────────────────┘ │
│ ┌─────────────┐ ┌────────────┐ │
│ │ 🌍 WIDER    │ │ 📡 SIGNAL  │ │
│ │ Why Venice  │ │ 5 stories  │ │
│ │ ran on salt │ │ chips · AI │ │
│ └─────────────┘ └────────────┘ │
│ ┌─────────────┐ ┌────────────┐ │
│ │ 🚀 FOUNDER  │ │ 🛠 LEVEL UP│ │
│ │ Today's     │ │ This week's│ │
│ │ problem     │ │ quest      │ │
│ └─────────────┘ └────────────┘ │
│                                │
│  Today    Map   Quests   Ideas │
└────────────────────────────────┘
```

Four tabs: **Today**, **Map**, **Quests**, **Ideas**. Past drops are reachable from Today.

### 5.2 The five daily sections

| Section | What it is | How often |
|---|---|---|
| ⚡ **Spark** | The EE lesson. One topic, 6–9 swipeable cards. | Daily |
| 🌍 **Wider World** | General-knowledge lesson in the same card format. Rotates through domains: history, economics and finance, psychology, biology and medicine, philosophy, geopolitics, art and design, space and physics, law, language. | Daily |
| 📡 **Signal** | Five news stories. Each has one line on what happened, one line on why it matters to an EE student, a category tag, and a link to the source. | Daily |
| 🚀 **Founder Mode** | Alternates between a short teardown of a well-known hardware or deep-tech company and a "problem to solve" prompt where Itai types a two-line answer and gets pushback. | Daily |
| 🛠 **Level Up** | One concrete quest to build a skill or a resume line. | New quest weekly |

### 5.3 Lessons are cards, not articles

A lesson is structured data that the app renders as full-screen cards you swipe through, like stories. The model chooses the sequence from a fixed set of card types:

| Card | Contents |
|---|---|
| Hook | A surprising question or claim. |
| Idea | One idea in at most about 45 words, with an optional formula. |
| Analogy | The idea restated as an everyday comparison. |
| Visual | One of: a plot, a block diagram, a side-by-side comparison, a big-number stat, a timeline, or an interactive widget. |
| Real world | Where this shows up in a product or industry, with Israeli industry examples where they fit. |
| Quiz | A multiple-choice question with a short explanation after answering. |
| Go deeper | Search links built by the app from a query the model supplies. The model never writes URLs, so links cannot be invented. |

**Interactive widgets.** The app ships a small catalog of hand-built widgets with sliders, and the model picks one and sets its parameters. Starting catalog of six to eight, for example: RC filter response, Fourier series builder, sampling and aliasing, phasors on the complex plane, logic gate playground, op-amp gain, diode I-V curve, AM/FM modulation. Topics with no matching widget use the other visual kinds.

**Rules that keep it light:** a word cap per card, at least one visual and one quiz per lesson, and no card that is only a paragraph.

**Ask about this.** Every lesson has a box to ask a follow-up question, answered by the model with the lesson as context. It counts against the shared on-demand cap in section 7.

### 5.4 Map

A visual map of the EE curriculum: courses as clusters, topics as nodes. A node lights up when its lesson is completed. Tapping a lit node reopens that lesson. Tapping an unlit node lets Itai request it as tomorrow's Spark.

### 5.5 Quests (skills and resume)

- A seed list of quests written at build time: tools (Git, Python for engineers, LTspice, KiCad, Verilog and FPGA, MATLAB, Linux, an embedded board), mini-projects, competitions, a GitHub portfolio, preparing for a student position.
- Each week the model adds one new quest tied to recent lessons.
- Each quest has a status: to do, doing, done.
- A finished quest produces a suggested resume bullet. Finished bullets collect in one copyable list.

### 5.6 Ideas (founder notebook)

- A notebook for startup ideas. Each idea has a title and a few lines.
- A "stress-test" button asks the model for pushback: who the customer is, why now, what the hardest part is.
- Answers to Founder Mode prompts are saved here too.

### 5.7 Motivation mechanics (Claude's call)

- A streak that forgives one missed day a week, so a miss does not feel like failure.
- The map lighting up is the main sense of progress.
- A morning notification when the drop is ready. This is built last in version 1 and may ship after it if it blocks the rest. On iPhone it works only after the app is added to the home screen.

## 6. Content engine

### 6.1 Curriculum map

A topic list stored in the project as data, built from two sources:

1. **Itai's actual degree.** He is in the Hebrew program. Sources are recorded in [curriculum-sources.md](../../curriculum-sources.md):
   - **Current courses (semester A, 2026–27), from his five syllabi:** Harmonic Analysis, Complex Functions, Introduction to Probability and Statistics, Quantum Physics of Atoms and Solid State, Circuits and Linear Systems. The syllabi give topics in teaching order by unit, lecture or week, and the topic data follows that order.
   - **The rest of the degree, from his class's shared Drive:** 27 mandatory course folders across years 1–3 and 10 specialization tracks. Only course names and structure are taken from it. The material inside is other students' work and is not copied or reused.
   - Physics Laboratory is filed under his current semester in the Drive, but he supplied no syllabus for it. It is listed and left unticked until he says otherwise.
   - TAU's published 2020–2024 English-program curriculum is a cross-check only.
2. **Industry extras** not in the syllabus (Claude's call): version control, reading datasheets, PCB design, FPGA and hardware description languages, embedded systems, test equipment, chip fabrication, machine learning basics, power electronics and electric vehicles, RF and 5G.

Each course breaks into roughly 8–15 lesson-sized topics. The builder writes these.

**Language (Claude's call):** lessons are in English, but his lectures are in Hebrew. The first time a lesson uses a key course term, it shows the Hebrew term beside it, so he can connect the lesson to what he hears in class.

**Settings (Claude's call):** he can tick which of the listed courses he is taking now. He cannot add a new course from the app in version 1. A new course is added by editing the project's topic data, so the topic list stays a plain data file.

### 6.2 Picking the day's topic

Code picks the topic, not the model. Rough weights (Claude's call, tunable):

| Source | Share |
|---|---|
| Courses he is taking now | 50% |
| Review of earlier courses | 20% |
| Preview of what is coming, including specialization tracks | 15% |
| Industry extras | 15% |

A topic requested from the Map goes first. Completed topics are not repeated until the list is exhausted.

**Following the lectures (Claude's call).** Topics inside a course are stored in teaching order. Each current course has an "I'm about here" marker in settings. It starts from an estimate: the semester's start date mapped onto the week, lecture or unit numbers in his syllabi. Itai can drag it. For current courses the picker draws from topics at or just behind the marker, so a lesson reinforces something recently taught and never jumps weeks ahead. Looking ahead is the job of the preview share.

### 6.3 Generating the drop

- A scheduled job runs every day at 05:00 Israel time.
- It fetches the news feeds, then makes one model call per section and stores the result as that day's drop.
- Each call returns structured data checked against the card format. A failed check is retried once.
- If a section still fails, the app shows the other sections and marks that one as unavailable. The job can be re-run by hand.
- **Fact-check pass.** After Spark and Wider World are written, a second model call checks each one for wrong formulas, wrong facts and claims that are overstated, and returns corrections that are applied before the drop is stored. This is what the extra budget in section 7 pays for. It lowers the error risk in section 9 but does not remove it.
- The model is told what he is studying, his level, and which topics and titles were already covered.

### 6.4 News sources

Free feeds, fetched with a feed library. Starting set (Claude's call): Hacker News, arXiv (electrical engineering and AI categories), IEEE Spectrum, MIT Technology Review, Ars Technica, Quanta Magazine, and one Israeli tech outlet. The model picks five from the last 24 hours and never sees or writes anything not in the feeds.

## 7. How it is built (Claude's call)

- **App:** Next.js on Vercel, TypeScript, installable to the home screen. Today's drop stays readable offline once loaded.
- **AI:** the official Anthropic SDK called from the server only. Follow the `claude-api` skill for request shape.
- **Storage:** one small server-side store holding each day's drop and Itai's progress, so phone and Mac share state. The builder picks the store.
- **Schedule:** Vercel's scheduled jobs.
- **Access:** a single passcode set as a server setting. Everything that reads his data or spends money sits behind it. The scheduled job is protected separately.
- **Cost guards:**
  - One drop per day.
  - One shared cap of 30 a day across every on-demand model call: lesson follow-up questions, idea stress-tests and Founder Mode pushback.
  - The app records the token usage of every model call and keeps a month-to-date cost.
  - On-demand calls pause for the rest of the month once that cost reaches the monthly ceiling minus what the remaining daily drops need. The drop itself is never blocked by on-demand use.
  - Monthly ceiling: $15 (Itai's call). Itai sets the same figure as the spend limit in the Anthropic console as a backstop.
  - Expected split, all estimates: about $5–7 for the daily drops, about $1–2 for the fact-check pass, and the rest as room for on-demand calls.

## 8. Left to the builder

- Visual design: colors, type, motion. It must feel energetic and polished on a phone.
- The exact card data format and the widget catalog beyond the examples.
- The topic breakdown of each course.
- Which store, feed library and animation library.
- Prompt wording for each section.
- Tests. At minimum: the card format check, the topic picker, and a command that generates a drop on demand.
- Project docs under `docs/`, kept current as work lands.

## 9. Risks

- **Wrong facts.** The model can make mistakes in formulas or company stories. Lessons carry an "AI-written" note and a button to flag an error. This is why the app is not for exam prep.
- **Cost drift.** The $5–7 a month figure is an estimate. The first week of real use gives the true number.
- **Curriculum drift.** Later semesters come from the class Drive's folder names, not from syllabi, so their topic breakdowns are the builder's best reading until Itai supplies those syllabi.
- **Notifications on iPhone** depend on the home-screen install and may be unreliable.

## 10. Pending from Itai

1. ~~His real course list this semester.~~ Answered 2026-11-26: five syllabi supplied, Hebrew program. See section 6.1.
2. ~~The monthly cost ceiling.~~ Answered 2026-11-26: $15.
3. The date his semester started, to seed the "I'm about here" markers. It can also just be entered in settings.
