import { describe, expect, it } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { DropSchema, LessonDraftSchema, LessonSchema, type Card, type LessonDraft } from "./schema";
import { validateLesson } from "./validate";

const opts = { requireHebrew: false };
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

const base: LessonDraft = {
  title: "Why op-amps work",
  teaser: "Feedback makes a crude amplifier precise.",
  minutes: 4,
  cards: [
    { type: "hook", emoji: "⚡", text: "What if one tiny chip could amplify anything?" },
    { type: "idea", title: "Gain", text: "Gain is output divided by input.", formula: "A = V_o / V_i", hebrew: null },
    { type: "analogy", emoji: "🔊", text: "Like a megaphone for voltages." },
    {
      type: "visual",
      caption: "A stat",
      visual: { kind: "stat", value: "10^5", label: "typical open-loop gain" },
    },
    {
      type: "quiz",
      question: "Gain of 10 on 2 V in?",
      options: ["5 V", "12 V", "20 V"],
      answerIndex: 2,
      explanation: "10 times 2 V is 20 V.",
    },
    { type: "realworld", title: "Phones", text: "Microphone signals are amplified first." },
    { type: "deeper", links: [{ label: "Op-amps", query: "op amp basics", site: "youtube" }] },
  ],
};

const withCards = (cards: Card[]): LessonDraft => ({ ...base, cards });
const replaceAt = (i: number, card: Card) => withCards(base.cards.map((c, j) => (j === i ? card : c)));
const withFormula = (formula: string) => replaceAt(1, { ...(base.cards[1] as Extract<Card, { type: "idea" }>), formula });

describe("validateLesson", () => {
  it("accepts a valid 7-card lesson", () => {
    expect(validateLesson(base, opts)).toEqual([]);
  });

  it("flags too few cards", () => {
    const short = withCards([base.cards[0], base.cards[3], base.cards[4], base.cards[5], base.cards[6]]);
    expect(validateLesson(short, opts)).toEqual(["expected 6–9 cards"]);
  });

  it("flags too many cards", () => {
    const extra = base.cards[5];
    const long = withCards([...base.cards.slice(0, 6), extra, extra, extra, base.cards[6]]);
    expect(validateLesson(long, opts)).toEqual(["expected 6–9 cards"]);
  });

  it("flags a first card that is not a hook", () => {
    const swapped = withCards([base.cards[1], base.cards[0], ...base.cards.slice(2)]);
    expect(validateLesson(swapped, opts)).toEqual(["first card must be a hook"]);
  });

  it("flags a last card that is not deeper", () => {
    const swapped = withCards([...base.cards.slice(0, 5), base.cards[6], base.cards[5]]);
    expect(validateLesson(swapped, opts)).toEqual(["last card must be a deeper card"]);
  });

  it("flags a deeper card with no links or more than 3", () => {
    expect(validateLesson(replaceAt(6, { type: "deeper", links: [] }), opts)).toEqual([
      "deeper card needs 1–3 links",
    ]);
    const link = { label: "x", query: "x", site: "web" as const };
    expect(validateLesson(replaceAt(6, { type: "deeper", links: [link, link, link, link] }), opts)).toEqual([
      "deeper card needs 1–3 links",
    ]);
  });

  it("flags a missing visual card", () => {
    const noVisual = withCards(base.cards.filter((c) => c.type !== "visual"));
    expect(validateLesson(noVisual, opts)).toEqual(["needs at least one visual card"]);
  });

  it("flags a missing quiz card", () => {
    const noQuiz = withCards(base.cards.filter((c) => c.type !== "quiz"));
    expect(validateLesson(noQuiz, opts)).toEqual(["needs at least one quiz card"]);
  });

  it("flags a hook over 25 words and accepts exactly 25", () => {
    expect(validateLesson(replaceAt(0, { type: "hook", emoji: "⚡", text: words(26) }), opts)).toEqual([
      "hook text over 25 words (card 1, 26 words)",
    ]);
    expect(validateLesson(replaceAt(0, { type: "hook", emoji: "⚡", text: words(25) }), opts)).toEqual([]);
  });

  it("splits words on any whitespace", () => {
    const text = Array.from({ length: 26 }, (_, i) => `w${i}`).join("\n  ");
    expect(validateLesson(replaceAt(0, { type: "hook", emoji: "⚡", text }), opts)).toHaveLength(1);
  });

  it("flags idea, analogy and realworld text over 45 words", () => {
    const idea = { ...(base.cards[1] as Extract<Card, { type: "idea" }>), text: words(46) };
    expect(validateLesson(replaceAt(1, idea), opts)).toEqual(["idea text over 45 words (card 2, 46 words)"]);
    expect(validateLesson(replaceAt(2, { type: "analogy", emoji: "🔊", text: words(46) }), opts)).toEqual([
      "analogy text over 45 words (card 3, 46 words)",
    ]);
    expect(validateLesson(replaceAt(5, { type: "realworld", title: "t", text: words(46) }), opts)).toEqual([
      "realworld text over 45 words (card 6, 46 words)",
    ]);
  });

  it("flags a quiz with the wrong number of options", () => {
    const quiz = base.cards[4] as Extract<Card, { type: "quiz" }>;
    expect(validateLesson(replaceAt(4, { ...quiz, options: ["a", "b"], answerIndex: 0 }), opts)).toEqual([
      "quiz needs 3–4 options (card 5)",
    ]);
    expect(
      validateLesson(replaceAt(4, { ...quiz, options: ["a", "b", "c", "d", "e"], answerIndex: 0 }), opts),
    ).toEqual(["quiz needs 3–4 options (card 5)"]);
  });

  it("flags a quiz answerIndex out of range", () => {
    const quiz = base.cards[4] as Extract<Card, { type: "quiz" }>;
    expect(validateLesson(replaceAt(4, { ...quiz, answerIndex: 3 }), opts)).toEqual([
      "quiz answerIndex out of range (card 5)",
    ]);
    expect(validateLesson(replaceAt(4, { ...quiz, answerIndex: -1 }), opts)).toEqual([
      "quiz answerIndex out of range (card 5)",
    ]);
  });

  it("flags an unknown widget id", () => {
    const bad = {
      type: "visual",
      caption: "w",
      visual: { kind: "widget", widgetId: "nope", params: [] },
    } as unknown as Card;
    expect(validateLesson(replaceAt(3, bad), opts)).toEqual(["unknown widget id 'nope' (card 4)"]);
  });

  it("accepts a known widget", () => {
    const ok: Card = {
      type: "visual",
      caption: "w",
      visual: { kind: "widget", widgetId: "rc-filter", params: [{ name: "r_ohm", value: 100 }] },
    };
    expect(validateLesson(replaceAt(3, ok), opts)).toEqual([]);
  });

  it("flags a formula that does not parse", () => {
    expect(validateLesson(withFormula("\\frac{1}{"), opts)).toContainEqual(expect.stringContaining("formula"));
    expect(validateLesson(withFormula("\\frac{1}{"), opts)).toHaveLength(1);
  });

  it("requires a hebrew gloss only when asked", () => {
    expect(validateLesson(base, { requireHebrew: true })).toEqual([
      "needs at least one idea card with a hebrew gloss",
    ]);
    const idea = {
      ...(base.cards[1] as Extract<Card, { type: "idea" }>),
      hebrew: { en: "gain", he: "הגבר" },
    };
    expect(validateLesson(replaceAt(1, idea), { requireHebrew: true })).toEqual([]);
  });

  it("reports every broken rule, not just the first", () => {
    const errors = validateLesson(withCards([base.cards[1], base.cards[2]]), opts);
    expect(errors).toEqual(
      expect.arrayContaining([
        "expected 6–9 cards",
        "first card must be a hook",
        "last card must be a deeper card",
        "needs at least one visual card",
        "needs at least one quiz card",
      ]),
    );
  });
});

describe("sample drop fixture", () => {
  it("parses with DropSchema", () => {
    expect(DropSchema.safeParse(sampleDrop).success).toBe(true);
  });

  it("has lessons that pass validateLesson", () => {
    if (sampleDrop.spark.status !== "ok" || sampleDrop.wider.status !== "ok") throw new Error("fixture");
    expect(validateLesson(sampleDrop.spark.data, { requireHebrew: true })).toEqual([]);
    expect(validateLesson(sampleDrop.wider.data, opts)).toEqual([]);
  });

  it("gives the spark lesson the required parts", () => {
    if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
    const cards = sampleDrop.spark.data.cards;
    expect(cards.some((c) => c.type === "idea" && c.hebrew !== null && c.formula !== null)).toBe(true);
    expect(
      cards.some((c) => c.type === "visual" && c.visual.kind === "plot" && c.visual.points !== null),
    ).toBe(true);
    expect(
      cards.some((c) => c.type === "visual" && c.visual.kind === "widget" && c.visual.widgetId === "fourier-series"),
    ).toBe(true);
    expect(sampleDrop.signal.status === "ok" && sampleDrop.signal.data.stories).toHaveLength(5);
  });
});

describe("schemas", () => {
  it("LessonDraftSchema accepts a model draft with null plot points and rejects filled ones", () => {
    const plot: Card = {
      type: "visual",
      caption: "p",
      visual: { kind: "plot", expr: "sin(x)", xMin: 0, xMax: 6, xLabel: "x", yLabel: "y", points: null },
    };
    const draft = replaceAt(3, plot);
    expect(LessonDraftSchema.safeParse(draft).success).toBe(true);
    const filled = replaceAt(3, {
      ...plot,
      visual: { ...(plot as Extract<Card, { type: "visual" }>).visual, points: [[0, 0]] } as never,
    });
    expect(LessonDraftSchema.safeParse(filled).success).toBe(false);
  });

  it("LessonSchema accepts filled plot points and requires the extra fields", () => {
    const full = { ...base, section: "spark", label: "Spark", topicId: null, corrections: 0 };
    expect(LessonSchema.safeParse(full).success).toBe(true);
    expect(LessonSchema.safeParse(base).success).toBe(false);
  });
});
