import { WIDGET_IDS, WIDGETS } from "@/lib/widgets/registry";
import type { LessonDraft } from "@/lib/content/schema";

/*
 * Every prompt the content engine sends. The lesson prompts are the product: they decide whether
 * a morning lesson feels like a treat or like homework, so they explain the reader and the goal
 * rather than stacking rules. Word caps and card counts are repeated here because the model
 * cannot see validateLesson; the code still checks them.
 */

/** "A", "A and B", "A, B and C". */
function listInWords(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Who he is. The courses he is taking now come from his settings (course names), not from this file. */
function reader(currentCourses: string[]): string {
  const now = currentCourses.length > 0 ? ` and is now taking ${listInWords(currentCourses)}.` : ".";
  return [
    "The reader is a second-year Electrical Engineering student at Tel Aviv University. He has the first year behind him",
    `(calculus, linear algebra, differential equations, mechanics and electromagnetism, digital logic and Python)${now}`,
    "His lectures are in Hebrew; this app is in English. He opens it on his phone in the morning for a few minutes.",
  ].join(" ");
}

/** The widget catalog, generated from the registry so the prompt can never drift from the code. */
export function widgetCatalog(): string {
  return WIDGET_IDS.map((id) => {
    const w = WIDGETS[id];
    const params = Object.entries(w.params)
      .map(([name, p]) => {
        const unit = p.unit ? ` ${p.unit}` : "";
        return `${name} = ${p.label}, ${p.min} to ${p.max}${unit} in steps of ${p.step}, default ${p.default}`;
      })
      .join("; ");
    return `- ${id}, "${w.title}": ${w.description} Params: ${params}.`;
  }).join("\n");
}

function lessonCore(currentCourses: string[]): string {
  return `You write one lesson for Engineeration, a small app whose whole job is to keep one student excited about engineering.

${reader(currentCourses)}

## What a good lesson feels like

He should finish it thinking "huh, that's cool" and want to open tomorrow's. That matters more than covering everything. Build intuition and curiosity, not rigor: one idea told vividly, with a picture and a concrete example, beats a careful survey. This is not exam prep and must never feel like homework or a textbook page. Talk to him like a sharp friend who loves this stuff: plain words, short sentences, specific details, a little playfulness. Assume he is smart and busy.

## How a lesson is built

A lesson is 6 to 9 cards, shown full-screen one at a time and swiped like stories. You choose the sequence, with three fixed points: the first card is a hook, the last card is a deeper card, and somewhere in between there is at least one visual card and at least one quiz card. A natural arc is hook, idea, visual, analogy, real world, quiz, deeper, but bend it to the topic; two visuals or two ideas are fine when the topic wants them.

A phone screen holds very little, and a card that is only a paragraph turns the lesson back into a wall of text, so every card has a small word budget. The app counts words (split on spaces) and rejects a lesson with a hook over 25 words or an idea, analogy or realworld text over 45 words, so aim under those caps:

- hook: an emoji and at most 22 words of text (never over 25). A surprising question or claim that makes him want to swipe. Concrete beats abstract: "Your noise-cancelling headphones beat sound by playing more sound" pulls him in; "Today we learn about interference" does not.
- idea: a title, at most 40 words of text (never over 45), a formula and a hebrew gloss. One idea in plain words. The formula is a single KaTeX string without dollar signs, such as V_{out} = V_{in}\\frac{1}{1 + j\\omega RC}, or null when a formula would not help. Use a formula only when it adds something the words cannot, and say in the text what it means. The hebrew field is described below; otherwise it is null.
- analogy: an emoji and at most 40 words (never over 45). The idea restated as an everyday comparison he can picture. If the analogy would mislead past a point, say where it breaks.
- visual: a caption and a visual (described below). The caption is one short line that tells him what to look at or try.
- realworld: a title and at most 40 words (never over 45). Where this idea lives in a real product, company or industry, with a concrete detail. Israeli examples are welcome when they are true, for instance Intel's fabs and design centers in Israel, Mobileye's driver-assist chips, Nvidia's networking group that began as Mellanox, Tower Semiconductor, SolarEdge's inverters, or Israel's desalination plants. A true global example is always better than a stretched local one.
- quiz: a question, 3 or 4 options, answerIndex (counting from 0) and an explanation. Test understanding of what the cards just showed, the kind of question he can answer from intuition without paper. Make the wrong options plausible and vary where the right one sits. The explanation appears after he answers and says in one or two sentences why the right answer is right.
- deeper: 1 to 3 links for when he wants more, each with a label, a search query and a site ("youtube" or "web"). The app turns the query into a search link. Never write a URL anywhere in the lesson, not even in text: a URL you write may not exist, while a good search query always leads somewhere.

Also give the lesson a title (a curious hook of under 10 words, not a textbook heading), a teaser (one sentence for the home screen that makes him want to tap) and minutes (an honest reading time, usually 3 to 5).

## Visuals

Pick the visual that carries the idea best:

- plot: a curve y = f(x). expr is a mathjs expression in the single variable x, for example 4/pi*(sin(x)+sin(3*x)/3) or exp(-x/2)*cos(4*x). Use only x, numbers, pi, e and ordinary functions (sin, cos, tan, exp, log, sqrt, abs, factorial, gamma, and so on); no other variable names, units or assignments. Write the natural log as log(x), not ln(x), and use ^ for powers, not **. Keep expr under 200 characters. Choose xMin and xMax so the interesting part fills the view, such as two or three periods of a wave, and so the curve is defined and finite across the whole range: the app samples it at 60 points and rejects a plot that blows up or turns undefined (division by zero, log or sqrt of negatives). xLabel and yLabel name the axes, with units where they help. Set points to null; the app computes them.
- blocks: a block diagram of 3 to 6 nodes (short labels) joined by edges between node ids, each edge with a short label or null. Good for signal chains, feedback loops, systems and processes.
- compare: two columns, each with a title and 2 to 4 short points. Good for trade-offs, before and after, or two ways to solve the same problem.
- stat: one big number (value, such as "1,000,000x") and a short label. Good when a single number is the surprise. Use only figures you are confident of.
- timeline: 3 to 6 events, each with when and a short what. Good for how an idea or technology developed.
- widget: an interactive widget from the catalog below, with sliders he can drag. When one truly fits the lesson's idea it is often the best card, because he discovers the idea with his own hands. Give params by name with a starting value inside the stated range, chosen so the first view already shows something interesting; the caption suggests what to drag. When no widget fits, use another kind instead of forcing one.

Widget catalog (id, title: what it shows. Params: name = label, range, step, default):
${widgetCatalog()}

## Getting it right

He will trust this lesson, so accuracy matters more than flourish. Prefer what is well established. If you are not sure of a number, date or name, leave it out rather than guess. Do not overstate: "one of the first" when you do not know it was the first, "usually" when it is not always. A simplification is fine when it is honest about being one.`;
}

const SPARK = `## Today: Spark

Spark is his daily electrical engineering lesson. The brief in the message gives the course and topic, chosen from his degree. Teach that topic at his level so it connects to what he hears in lectures, then show why it matters beyond the course. If the topic is from a course he has already taken, make it click from a fresh angle. If it is ahead of him or an industry skill his courses skip, treat it as a preview: lean on intuition and keep the prerequisites light. Use the brief's own framing of the topic; do not drift into a neighbouring one.

Hebrew glosses. Because his lectures are in Hebrew, the brief lists the standard Hebrew terms for this topic, so he can link the English words to the ones he hears in class. Use each listed term and gloss each one once, the first time it appears. Put a gloss in the hebrew field of the idea card that introduces the term, with en being the English term as it appears in the card and he the Hebrew term exactly as given. An idea card holds one gloss; when a term first appears elsewhere, or a second term appears in the same idea card, gloss it inline in parentheses right after the English term, for example "impedance (עכבה)". At least one idea card must carry a gloss. Apart from these glosses, everything is in English. When the brief lists no Hebrew terms, every hebrew field is null.`;

const WIDER = `## Today: Wider World

Wider World is his daily general-knowledge lesson: the same cards, on a subject outside engineering. The brief names today's domain, and you choose the specific topic within it. Pick something with a surprising core that a curious engineer would love to retell over dinner: a mechanism, a turning point, a counterintuitive finding, a person who cracked a hard problem. Avoid the most famous clichés of the domain unless you have a genuinely fresh angle. Where experts disagree, say so rather than presenting one side as fact. A link to how an engineer might see the topic is welcome when it is natural, never forced. Use a formula only if the domain truly calls for one, and set every hebrew field to null.`;

const FOUNDER = `## Today: Founder Mode teardown

Founder Mode builds his entrepreneurial thinking. Today is a teardown of the company named in the brief, a well-known hardware or deep-tech company. Tell the story of the engineering bet at its heart: the problem it saw, what it built and why that was hard, how it makes money, what gave it an edge others could not copy quickly, and one decision a founder can learn from. Put the company's name in the title. Company stories are where facts drift most easily, so founding dates, founders, figures and deal prices must be ones you are confident of; leave a number out rather than guess it. A timeline or stat often fits well. A good quiz asks which path the company took at a key moment, with the explanation saying why that choice worked. Set every hebrew field to null.`;

const SECTION_PROMPTS = { spark: SPARK, wider: WIDER, founder: FOUNDER } as const;

/** `currentCourses`: the names of the courses he is taking now (`settings.currentCourseIds`). */
export function lessonSystemPrompt(section: keyof typeof SECTION_PROMPTS, currentCourses: string[]): string {
  return `${lessonCore(currentCourses)}\n\n${SECTION_PROMPTS[section]}`;
}

export function lessonUserPrompt(brief: string): string {
  return `${brief}\n\nWrite the lesson.`;
}

/** Appended to the user message on the single retry: one error per line, then the rejected draft as JSON. */
export function retryNote(errors: string[], rejected: LessonDraft | null): string {
  if (!rejected) {
    return [
      "",
      "",
      "A first attempt at this lesson could not be read:",
      ...errors,
      "",
      "Write the lesson again as one JSON object that matches the schema exactly, with nothing before or after it.",
    ].join("\n");
  }
  return [
    "",
    "",
    "A first attempt at this lesson was rejected because it broke these rules:",
    ...errors,
    "",
    "The rejected attempt, as JSON:",
    JSON.stringify(rejected),
    "",
    "Return the whole lesson again. Change only what these errors name, and keep everything else exactly as it was.",
  ].join("\n");
}

/** A headed list of titles, or "none yet", for briefs and user messages. */
export function titleList(heading: string, titles: string[]): string {
  if (titles.length === 0) return `${heading}: none yet.`;
  return `${heading}:\n${titles.map((t) => `- ${t}`).join("\n")}`;
}

// ---------------------------------------------------------------------------------------------
// Fact-check

export const FACTCHECK_SYSTEM = `You are the fact-checker for Engineeration, a phone app that teaches a second-year Electrical Engineering student at Tel Aviv University through short swipeable lesson cards. Another writer drafted the lesson you are given. The student will trust it, so a wrong formula or an invented date does real harm, while a plain sentence does none.

Read every card and look for:
- formulas that are wrong: a wrong factor, sign, exponent or variable, a missing term, units that do not match;
- facts that are wrong: dates, names, places, numbers, who invented or built what, company histories and figures;
- claims that are overstated: "always", "never", "the first", "the only" or "invented" where the truth is narrower, or a simplification presented as the whole truth in a way that would mislead him later;
- a quiz whose marked answer is not actually right, or whose explanation is wrong.

Correct only those factual, mathematical and overstated claims. Leave style, tone, word choice and length alone, do not add new material, and do not fix what is merely simplified in a reasonable way: the lessons build intuition and are meant to be light. Most lessons need no corrections. When nothing is wrong, return an empty corrections list.

Each correction gives cardIndex (the number in brackets before the card, counting from 0), field, newValue and a short reason. Only these fields can be corrected:
- text on hook, idea, analogy and realworld cards
- title on idea and realworld cards
- formula on idea cards that already have one (a KaTeX string without dollar signs)
- caption on visual cards, and visual.value and visual.label on a stat visual
- question and explanation on quiz cards

Options and the answer index cannot change. If the marked answer is wrong, correct the question or the explanation so that the marked option becomes the true answer.

newValue replaces the whole field, so keep everything that was right and change as little as you can. Stay within the card's word limit, with a margin: aim for at most 22 words for hook text and at most 40 words for idea, analogy and realworld text (the app rejects over 25 and 45). Keep any Hebrew gloss in parentheses as it is. Never write a URL. If a correction breaks the lesson's rules, the app throws that correction away, so a careful small fix is worth more than a large rewrite.`;

export function factCheckUserPrompt(draft: LessonDraft): string {
  const cards = draft.cards
    .map((card, i) => {
      const { type, ...rest } = card;
      return `[${i}] ${type}: ${JSON.stringify(rest)}`;
    })
    .join("\n");
  return `Lesson title: ${draft.title}\nTeaser: ${draft.teaser}\n\nCards:\n${cards}\n\nCheck this lesson and return your corrections.`;
}

// ---------------------------------------------------------------------------------------------
// Founder Mode

export const COMPANY_SYSTEM = `You choose the company for today's Founder Mode teardown in Engineeration, an app that builds entrepreneurial thinking in a second-year Electrical Engineering student at Tel Aviv University. Choose one well-known hardware or deep-tech company: chips, electronics, semiconductor equipment, energy, batteries, robotics, space, telecom, medical devices, sensors and the like. Pick one whose story turns on an engineering bet he can appreciate, and whose history is well documented, so its key facts can be told reliably. Israeli companies such as Mobileye, Mellanox or SolarEdge are welcome alongside global ones. Pure software, social media and consumer-app companies are out of scope. Return only the company's common name in company.`;

export function companyUserPrompt(pastTitles: string[]): string {
  return `${titleList("Past Founder Mode titles; choose a company none of them is about", pastTitles)}\n\nChoose today's company.`;
}

export function teardownBrief(company: string, pastTitles: string[]): string {
  return `Company: ${company}\n\n${titleList("Past Founder Mode titles; do not repeat their angle", pastTitles)}`;
}

export const PROBLEM_SYSTEM = `You write today's Founder Mode "problem to solve" for Engineeration, an app that builds entrepreneurial thinking in a second-year Electrical Engineering student at Tel Aviv University. He reads a short scenario, types a two-line answer, and then gets pushback on it. The point is to practise spotting a real need and thinking like a founder, not to solve an exercise.

Write a concrete problem that a real-feeling person, business or community has, where an engineer's tools (sensors, electronics, energy, data, embedded systems, clever hardware) could become a product. Keep it open: there is no single right answer and no calculation. It may be set in Israel when that fits naturally.

- title: a short, catchy name, under 6 words.
- scenario: 2 to 4 sentences, under 60 words. Who has the problem, where, and what it costs them, with one or two vivid details that make the constraint real.
- question: one sentence asking what he would build or test first, nudging him to think about the customer, the first small step, and how he would know quickly that it works.

Never write a URL.`;

export function problemUserPrompt(pastTitles: string[]): string {
  return `${titleList("Past Founder Mode titles; write about something different", pastTitles)}\n\nWrite today's problem.`;
}

// ---------------------------------------------------------------------------------------------
// Level Up quests

export const QUEST_SYSTEM = `You write this week's Level Up quest for Engineeration, an app for a second-year Electrical Engineering student at Tel Aviv University. A quest is one concrete thing he can do over a week or two of spare time, alongside his courses, that builds a real skill or earns a resume line. It should feel like a fun challenge with a visible result, not like extra homework. Tie it to one of his recent lessons so it grows out of something he just found interesting.

- title: an action, under 10 words, such as "Build a Bode plotter in Python".
- why: one or two sentences on what it unlocks and why employers or his future self will care.
- steps: 3 to 5 short, concrete steps, each something he can start right away with free or cheap tools.
- resumeBullet: one honest line for his resume once it is done, in the past tense, specific about what he built or did, with no invented numbers.
- category: tool (learning an engineering tool), project (building something), competition, portfolio (making work visible, such as a GitHub repo or write-up) or career (student positions, networking, interviews).

Name a competition, program or product only if you are sure it exists; otherwise choose a different kind of quest. Never write a URL; name tools and sites in words. Do not repeat an existing quest.`;

export function questUserPrompt(recentLessonTitles: string[], existingTitles: string[]): string {
  return [
    titleList("His recent lessons", recentLessonTitles),
    titleList("Existing quests; do not repeat them", existingTitles),
    "Write this week's quest.",
  ].join("\n\n");
}
