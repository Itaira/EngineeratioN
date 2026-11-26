import { describe, expect, it } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import type { Ai } from "@/lib/ai/types";
import { LessonDraftSchema, LessonSchema, type Card, type LessonDraft } from "@/lib/content/schema";
import { validateLesson } from "@/lib/content/validate";
import { getTopic } from "@/lib/curriculum";
import { buildDigest } from "@/lib/news/digest";
import type { FeedItem } from "@/lib/news/fetch";
import { deeperUrl } from "@/lib/content/links";
import { generateLesson } from "./lesson";
import { sparkSpec } from "./spark";

/*
 * No model call has ever been made with the Hebrew prompts (no API key on this machine), so these
 * tests stand in for one: a fake model returns the kind of Hebrew lesson the prompts ask for, and
 * everything after the model (validation, the one retry, the fact-check, the gloss requirement,
 * plot sampling, widget clamping, the stored schema) must accept it. Hebrew text, a LaTeX formula,
 * gloss pairs, a plot, a widget, a quiz and Hebrew search queries.
 */

const HEBREW_LETTERS = /[א-ת]/;

const hebrewDraft: LessonDraft = {
  title: "כל גל הוא ערימה של סינוסים",
  teaser: "איך בונים גל ריבועי חד מכמה גלי סינוס עדינים, ואיך זה מסתתר בכל קובץ שמע.",
  minutes: 4,
  cards: [
    { type: "hook", emoji: "🎛️", text: "גל ריבועי הוא בעצם ערימה של סינוסים. תוסיף עוד אחד, ועוד אחד, ותראה אותו נולד." },
    {
      type: "idea",
      title: "פירוק לתדרים",
      text: "טור פורייה מפרק אות מחזורי לסכום של סינוסים וקוסינוסים בתדרים שהם כפולות של תדר היסוד. לכל תדר יש מקדם שאומר כמה ממנו נמצא באות.",
      formula: "f(t)=\\frac{a_0}{2}+\\sum_{n=1}^{\\infty}\\left(a_n\\cos n\\omega_0 t+b_n\\sin n\\omega_0 t\\right)",
      hebrew: { en: "Fourier series", he: "טור פורייה" },
    },
    {
      type: "idea",
      title: "גל ריבועי",
      text: "בגל ריבועי נשארות רק ההרמוניות האי-זוגיות, וכל אחת חלשה פי n מהיסוד. לכן כדי לקבל פינות חדות צריך הרבה הרמוניות.",
      formula: "\\frac{4}{\\pi}\\sum_{k=0}^{\\infty}\\frac{\\sin((2k+1)\\omega_0 t)}{2k+1}",
      hebrew: { en: "harmonic", he: "הרמונית" },
    },
    {
      type: "visual",
      caption: "שלוש הרמוניות כבר נראות כמו גל ריבועי מעוגל",
      visual: {
        kind: "plot",
        expr: "4/pi*(sin(x)+sin(3*x)/3+sin(5*x)/5)",
        xMin: -6.3,
        xMax: 6.3,
        xLabel: "זמן (rad)",
        yLabel: "משרעת",
        points: null,
      },
    },
    {
      type: "visual",
      caption: "גרור את מספר ההרמוניות ותראה איך הפינות מתחדדות",
      visual: {
        kind: "widget",
        widgetId: "fourier-series",
        params: [
          { name: "wave", value: 0 },
          { name: "harmonics", value: 5 },
        ],
      },
    },
    {
      type: "analogy",
      emoji: "🎵",
      text: "זה כמו אקורד בפסנתר: צליל אחד שנשמע מורכב הוא בעצם כמה צלילים טהורים שמנגנים יחד. טור פורייה אומר איזה צלילים, ובאיזו עוצמה.",
    },
    {
      type: "realworld",
      title: "דחיסת קול ותמונה",
      text: "קבצי MP3 ותמונות JPEG שומרים בעיקר את התדרים החשובים ומוותרים על מה שהאוזן והעין ממילא לא קולטות. בלי פירוק לתדרים אי אפשר לדחוס כך.",
    },
    {
      type: "quiz",
      question: "מה קורה לגל הריבועי כשמוסיפים לו עוד הרמוניות?",
      options: ["הפינות נעשות חדות יותר", "תדר היסוד משתנה", "הגל הופך לסינוס אחד", "המשרעת יורדת לאפס"],
      answerIndex: 0,
      explanation: "כל הרמונית נוספת מוסיפה פרטים מהירים, ולכן המעבר בין הרמה העליונה לתחתונה מתחדד.",
    },
    {
      type: "deeper",
      links: [
        { label: "סרטון בעברית: טורי פורייה", query: "טורי פורייה הסבר", site: "youtube" },
        { label: "סרטון באנגלית: Fourier series", query: "3Blue1Brown Fourier series", site: "youtube" },
        { label: "מאמר בעברית: גל ריבועי והרמוניות", query: "גל ריבועי הרמוניות התמרת פורייה", site: "web" },
      ],
    },
  ],
};

const spec = {
  section: "spark" as const,
  label: "אנליזה הרמונית",
  topicId: "harmonic-analysis/fourier-series-basics",
  brief: "Topic: Fourier series (in Hebrew: טורי פורייה)",
  requireHebrew: true,
  currentCourses: ["אנליזה הרמונית"],
};

const withCard = (i: number, card: Card): LessonDraft => ({
  ...hebrewDraft,
  cards: hebrewDraft.cards.map((c, j) => (j === i ? card : c)),
});
const hebrewWords = (n: number) => Array.from({ length: n }, (_, i) => `מילה${"אבגדהוזחטי"[i % 10]}`).join(" ");

describe("a realistic Hebrew lesson draft", () => {
  it("is a valid model-facing draft and passes every lesson rule, gloss requirement included", () => {
    expect(LessonDraftSchema.parse(hebrewDraft)).toEqual(hebrewDraft);
    expect(validateLesson(hebrewDraft, { requireHebrew: true })).toEqual([]);
  });

  it("is written in Hebrew with the formula in LaTeX and its search queries in Hebrew and English", () => {
    const hook = hebrewDraft.cards[0];
    if (hook.type !== "hook") throw new Error("fixture");
    expect(hook.text).toMatch(HEBREW_LETTERS);
    const links = hebrewDraft.cards.at(-1);
    if (links?.type !== "deeper") throw new Error("fixture");
    expect(links.links.some((l) => HEBREW_LETTERS.test(l.query))).toBe(true);
    expect(links.links.some((l) => !HEBREW_LETTERS.test(l.query))).toBe(true);
    // Hebrew queries become valid, encoded search links; the model never writes a URL.
    const url = deeperUrl(links.links[0]);
    expect(url).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=%D7/);
  });

  it("counts Hebrew words on whitespace, so the caps work as they do in English", () => {
    const hook = (text: string) => withCard(0, { type: "hook", emoji: "🎛️", text });
    expect(validateLesson(hook(hebrewWords(25)), { requireHebrew: true })).toEqual([]);
    expect(validateLesson(hook(hebrewWords(26)), { requireHebrew: true })).toEqual(["hook text over 25 words (card 1, 26 words)"]);
    // A maqaf and a geresh do not split a word; newlines and double spaces do not add one.
    expect(validateLesson(hook("אי־שוויון ז'ורדן\n\nמכ״ם  ו-LTspice"), { requireHebrew: true })).toEqual([]);
    const idea = (text: string): Card => ({ type: "idea", title: "כותרת", text, formula: null, hebrew: { en: "norm", he: "נורמה" } });
    expect(validateLesson(withCard(1, idea(hebrewWords(45))), { requireHebrew: true })).toEqual([]);
    expect(validateLesson(withCard(1, idea(hebrewWords(46))), { requireHebrew: true })).toEqual(["idea text over 45 words (card 2, 46 words)"]);
  });

  it("is the shape the store keeps once generateLesson has run (plot points, clamped widget, Hebrew label)", async () => {
    const ai = createFakeAi([hebrewDraft, { corrections: [] }]);
    const lesson = await generateLesson(ai, spec);
    expect(LessonSchema.parse(lesson)).toEqual(lesson);
    expect(lesson.label).toBe("אנליזה הרמונית");
    expect(lesson.title).toBe(hebrewDraft.title);
    const plot = lesson.cards.find((c) => c.type === "visual" && c.visual.kind === "plot");
    expect(plot?.type === "visual" && plot.visual.kind === "plot" && plot.visual.points).toHaveLength(60);
    const widget = lesson.cards.find((c) => c.type === "visual" && c.visual.kind === "widget");
    expect(widget?.type === "visual" && widget.visual.kind === "widget" && widget.visual.params).toEqual([
      { name: "wave", value: 0 },
      { name: "harmonics", value: 5 },
    ]);
    // Only the two calls: the draft was valid at once, then the fact-check.
    expect(ai.calls.map((c) => c.kind)).toEqual(["drop", "factcheck"]);
    expect(ai.calls[0].mode).toBe("json");
  });
});

describe("the fact-check on a Hebrew lesson", () => {
  it("applies a Hebrew correction that keeps the rules and drops one that breaks a word cap", async () => {
    const good = {
      cardIndex: 2,
      field: "text",
      newValue: "בגל ריבועי נשארות רק ההרמוניות האי-זוגיות, וההרמונית ה-n חלשה פי n מהיסוד. לכן כדי לקבל פינות חדות צריך הרבה הרמוניות.",
      reason: "ניסוח מדויק יותר של משרעת ההרמונית",
    };
    const tooLong = { cardIndex: 6, field: "text", newValue: hebrewWords(60), reason: "ארוך מדי" };
    const ai = createFakeAi([hebrewDraft, { corrections: [tooLong, good] }]);
    const lesson = await generateLesson(ai, spec);
    expect(lesson.corrections).toBe(1);
    const idea = lesson.cards[2];
    expect(idea.type === "idea" && idea.text).toBe(good.newValue);
    const realworld = lesson.cards[6];
    expect(realworld.type === "realworld" && realworld.text).toMatch(/MP3/);
  });

  it("keeps the gloss, so the Spark requirement still holds after a correction", async () => {
    const fix = { cardIndex: 1, field: "title", newValue: "פירוק אות מחזורי לתדרים", reason: "דיוק" };
    const lesson = await generateLesson(createFakeAi([hebrewDraft, { corrections: [fix] }]), spec);
    expect(lesson.cards.some((c) => c.type === "idea" && c.hebrew?.he === "טור פורייה" && c.hebrew.en === "Fourier series")).toBe(true);
    expect(validateLesson(lesson, { requireHebrew: true })).toEqual([]);
  });

  it("cannot fill a null formula or touch the gloss", async () => {
    const noFormula = withCard(1, { ...(hebrewDraft.cards[1] as Extract<Card, { type: "idea" }>), formula: null });
    const sneaky = [
      { cardIndex: 1, field: "formula", newValue: "x^2", reason: "הוספה" },
      { cardIndex: 1, field: "hebrew.he", newValue: "משהו אחר", reason: "החלפה" },
    ];
    const lesson = await generateLesson(createFakeAi([noFormula, { corrections: sneaky }]), spec);
    expect(lesson.corrections).toBe(0);
    const idea = lesson.cards[1];
    expect(idea.type === "idea" && idea.formula).toBeNull();
    expect(idea.type === "idea" && idea.hebrew?.he).toBe("טור פורייה");
  });
});

describe("the Spark requirement that a gloss be present", () => {
  const noGloss: LessonDraft = {
    ...hebrewDraft,
    cards: hebrewDraft.cards.map((c) => (c.type === "idea" ? { ...c, hebrew: null } : c)),
  };

  it("asks for a retry when the Hebrew lesson carries no gloss, and accepts the retry that adds it", async () => {
    const ai = createFakeAi([noGloss, hebrewDraft, { corrections: [] }]);
    const lesson = await generateLesson(ai, spec);
    expect(ai.calls[1].user).toContain("needs at least one idea card with a hebrew gloss");
    // The rejected Hebrew draft goes back to the model intact, as JSON, not as \u escapes.
    expect(ai.calls[1].user).toContain("פירוק לתדרים");
    expect(lesson.cards.some((c) => c.type === "idea" && c.hebrew !== null)).toBe(true);
  });

  it("fails the section when the retry still has no gloss", async () => {
    await expect(generateLesson(createFakeAi([noGloss, noGloss]), spec)).rejects.toThrow(/hebrew gloss/);
  });

  it("does not ask for a gloss on a topic without Hebrew terms (Wider World, teardowns)", async () => {
    const ai = createFakeAi([noGloss, { corrections: [] }]);
    const lesson = await generateLesson(ai, { ...spec, section: "wider", requireHebrew: false, topicId: null, label: "היסטוריה" });
    expect(lesson.label).toBe("היסטוריה");
    expect(ai.calls).toHaveLength(2);
  });

  it("gets its requirement from a real topic: sparkSpec requires a gloss and tells the model both titles", () => {
    const found = getTopic("harmonic-analysis/fourier-series-basics");
    if (!found) throw new Error("topic");
    const s = sparkSpec({ ...found, bucket: "current" }, [], ["אנליזה הרמונית"]);
    expect(s.requireHebrew).toBe(true);
    expect(s.label).toBe("אנליזה הרמונית");
    expect(s.brief).toContain(found.topic.title);
    expect(s.brief).toContain(found.topic.titleHe);
    expect(s.brief).toContain("טור פורייה");
    expect(s.brief).toContain("Fourier series");
  });
});

describe("a Hebrew news digest", () => {
  const feed: FeedItem[] = Array.from({ length: 6 }, (_, i) => ({
    id: `n${i + 1}`,
    title: `Chip maker ${i + 1} unveils a new process`,
    url: `https://news.example/${i + 1}`,
    source: `Source ${i + 1}`,
    publishedAt: "2026-11-26T08:00:00.000Z",
    summary: `Summary ${i + 1}`,
  }));
  const story = (itemId: string, headline: string) => ({
    itemId,
    headline,
    what: "חברת שבבים הציגה תהליך ייצור חדש שמקטין את הצריכה של השבב.",
    why: "זה אומר שהטלפון הבא שלך יחזיק יותר זמן על סוללה אחת.",
    tag: "Chips" as const,
  });

  it("uses the Hebrew headline as the story title and maps back to the feed's url and source", async () => {
    const ai = createFakeAi([{ stories: [story("n1", "יצרנית שבבים מציגה תהליך חדש"), story("n2", "  תהליך ייצור חדש בדרך  "), story("n3", "עוד שבב קטן יותר")] }]);
    const digest = await buildDigest(ai, feed);
    expect(digest.stories.map((s) => s.title)).toEqual(["יצרנית שבבים מציגה תהליך חדש", "תהליך ייצור חדש בדרך", "עוד שבב קטן יותר"]);
    expect(digest.stories.map((s) => s.url)).toEqual([feed[0].url, feed[1].url, feed[2].url]);
    expect(digest.stories.map((s) => s.source)).toEqual([feed[0].source, feed[1].source, feed[2].source]);
    expect(digest.stories[0].tag).toBe("Chips");
    for (const s of digest.stories) expect(s.what).toMatch(HEBREW_LETTERS);
  });

  it("falls back to the feed's own title when the model returns an empty headline", async () => {
    const ai = createFakeAi([{ stories: [story("n1", ""), story("n2", "   "), story("n3", "כותרת בעברית")] }]);
    const digest = await buildDigest(ai, feed);
    expect(digest.stories.map((s) => s.title)).toEqual([feed[0].title, feed[1].title, "כותרת בעברית"]);
  });

  it("asks for Hebrew headlines in the prompt and offers the model no URL", async () => {
    const inner = createFakeAi([{ stories: [story("n1", "א"), story("n2", "ב"), story("n3", "ג")] }]);
    let system = "";
    const ai: Ai = { structured: (req) => ((system = req.system), inner.structured(req)), stream: inner.stream };
    await buildDigest(ai, feed);
    expect(system).toMatch(/everything you write is in Hebrew/);
    expect(system).toMatch(/headline \(a Hebrew headline/);
    expect(inner.calls[0].user).not.toContain("news.example");
  });
});
