import { describe, expect, it, vi } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import { AiOutputError, type Ai } from "@/lib/ai/types";
import { LessonSchema, type Card, type LessonDraft } from "@/lib/content/schema";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { generateLesson, type LessonSpec } from "./lesson";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture spark must be ok");
const { title, teaser, minutes, cards } = sampleDrop.spark.data;

/** The fixture Spark as the model would return it: plot points are null. */
const validDraft: LessonDraft = {
  title,
  teaser,
  minutes,
  cards: cards.map((c) => (c.type === "visual" && c.visual.kind === "plot" ? { ...c, visual: { ...c.visual, points: null } } : c)),
};
const tooFewCards: LessonDraft = { ...validDraft, cards: validDraft.cards.slice(0, 3) };
const fiftyWords = Array.from({ length: 50 }, (_, i) => `w${i}`).join(" ");

const withCard = (i: number, card: Card): LessonDraft => ({
  ...validDraft,
  cards: validDraft.cards.map((c, j) => (j === i ? card : c)),
});
const PLOT_INDEX = 3;
const WIDGET_INDEX = 4;

const plotOf = (cs: Card[]) => {
  const c = cs.find((x) => x.type === "visual" && x.visual.kind === "plot");
  if (!c || c.type !== "visual" || c.visual.kind !== "plot") throw new Error("no plot");
  return c.visual;
};
const badPlot = withCard(PLOT_INDEX, {
  type: "visual",
  caption: "A broken curve",
  visual: { ...plotOf(validDraft.cards), expr: "1/(x-x)" },
});

const spec: LessonSpec = {
  section: "spark",
  label: "Signals and Systems",
  topicId: "signals-systems/fourier-series",
  brief: "Topic: Fourier series",
  requireHebrew: true,
  currentCourses: ["Signals and Systems"],
};

const noCorrections = { corrections: [] };

describe("generateLesson", () => {
  it("retries once with the validation errors, then fact-checks and fills plot points", async () => {
    const ai = createFakeAi([tooFewCards, validDraft, noCorrections]);
    const lesson = await generateLesson(ai, spec);
    expect(ai.calls.map((c) => c.kind)).toEqual(["drop", "drop", "factcheck"]);
    expect(ai.calls[0].user).toContain(spec.brief);
    expect(ai.calls[0].user).not.toContain("6–9 cards");
    expect(ai.calls[1].user).toContain(spec.brief);
    expect(ai.calls[1].user).toContain("6–9 cards");
    expect(plotOf(lesson.cards).points).toHaveLength(60);
  });

  it("shows the rejected draft as JSON in the retry and asks to change only what the errors name", async () => {
    const ai = createFakeAi([tooFewCards, validDraft, noCorrections]);
    await generateLesson(ai, spec);
    expect(ai.calls[1].user).toContain(JSON.stringify(tooFewCards));
    expect(ai.calls[1].user).toMatch(/change only what these errors name/i);
    expect(ai.calls[0].user).not.toContain(JSON.stringify(tooFewCards));
  });

  it("puts every validation error on its own line in the retry message", async () => {
    const ai = createFakeAi([tooFewCards, validDraft, noCorrections]);
    await generateLesson(ai, spec);
    const lines = ai.calls[1].user.split("\n");
    for (const e of ["expected 6–9 cards", "last card must be a deeper card", "needs at least one quiz card"]) {
      expect(lines).toContain(e);
    }
  });

  it("returns a stored Lesson carrying the spec's section, label and topic", async () => {
    const lesson = await generateLesson(createFakeAi([validDraft, noCorrections]), spec);
    expect(LessonSchema.parse(lesson)).toEqual(lesson);
    expect(lesson).toMatchObject({
      section: "spark",
      label: spec.label,
      topicId: spec.topicId,
      corrections: 0,
      title: validDraft.title,
      teaser: validDraft.teaser,
      minutes: validDraft.minutes,
    });
    expect(lesson.cards).toHaveLength(validDraft.cards.length);
  });

  it("samples the plot the same way samplePlot does", async () => {
    const lesson = await generateLesson(createFakeAi([validDraft, noCorrections]), spec);
    const plot = plotOf(lesson.cards);
    expect(plot.points![0]).toEqual([plot.xMin, expect.closeTo(0)]);
    expect(plot.points![59][0]).toBeCloseTo(plot.xMax);
  });

  it("throws when the retry is still invalid", async () => {
    await expect(generateLesson(createFakeAi([tooFewCards, tooFewCards]), spec)).rejects.toThrow(/6–9 cards/);
  });

  it("counts a plot that cannot be sampled as a validation error", async () => {
    const ai = createFakeAi([badPlot, validDraft, noCorrections]);
    await generateLesson(ai, spec);
    expect(ai.calls[1].user).toMatch(/plot .*card 4/);
    await expect(generateLesson(createFakeAi([badPlot, badPlot]), spec)).rejects.toThrow(/plot/);
  });

  it("checks the Hebrew gloss only when the spec requires it", async () => {
    const noGloss: LessonDraft = {
      ...validDraft,
      cards: validDraft.cards.map((c) => (c.type === "idea" ? { ...c, hebrew: null } : c)),
    };
    const ai = createFakeAi([noGloss, validDraft, noCorrections]);
    await generateLesson(ai, spec);
    expect(ai.calls[1].user).toContain("hebrew gloss");
    const wider = await generateLesson(createFakeAi([noGloss, noCorrections]), {
      ...spec,
      section: "wider",
      topicId: null,
      requireHebrew: false,
    });
    expect(wider.section).toBe("wider");
  });

  it("applies a fact-check correction", async () => {
    const fixed = await generateLesson(
      createFakeAi([validDraft, { corrections: [{ cardIndex: 1, field: "text", newValue: "Corrected.", reason: "r" }] }]),
      spec,
    );
    expect(fixed.corrections).toBe(1);
    expect(fixed.cards[1]).toMatchObject({ type: "idea", text: "Corrected." });
  });

  it("drops only the correction that breaks validation and keeps the others", async () => {
    const lesson = await generateLesson(
      createFakeAi([
        validDraft,
        {
          corrections: [
            { cardIndex: 0, field: "text", newValue: "A corrected hook.", reason: "r" },
            { cardIndex: 1, field: "text", newValue: fiftyWords, reason: "too long" },
            { cardIndex: 2, field: "text", newValue: "A corrected analogy.", reason: "r" },
          ],
        },
      ]),
      spec,
    );
    expect(lesson.corrections).toBe(2);
    expect(lesson.cards[0]).toMatchObject({ text: "A corrected hook." });
    expect(lesson.cards[1]).toMatchObject({ text: (validDraft.cards[1] as { text: string }).text });
    expect(lesson.cards[2]).toMatchObject({ text: "A corrected analogy." });
  });

  it("drops a correction that breaks a formula, keeping a good one after it", async () => {
    const lesson = await generateLesson(
      createFakeAi([
        validDraft,
        {
          corrections: [
            { cardIndex: 1, field: "formula", newValue: "\\frac{1", reason: "r" },
            { cardIndex: 1, field: "title", newValue: "A corrected title", reason: "r" },
          ],
        },
      ]),
      spec,
    );
    expect(lesson.corrections).toBe(1);
    expect(lesson.cards[1]).toMatchObject({ title: "A corrected title", formula: (validDraft.cards[1] as { formula: string }).formula });
  });

  it("keeps the uncorrected draft when every correction breaks a rule", async () => {
    const kept = await generateLesson(
      createFakeAi([validDraft, { corrections: [{ cardIndex: 1, field: "text", newValue: fiftyWords, reason: "r" }] }]),
      spec,
    );
    expect(kept.corrections).toBe(0);
    expect(kept.cards[1]).toMatchObject({ text: (validDraft.cards[1] as { text: string }).text });
  });

  it("keeps the lesson when the fact-check call fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const lesson = await generateLesson(createFakeAi([validDraft, new Error("overloaded")]), spec);
    expect(lesson.corrections).toBe(0);
    expect(lesson.title).toBe(validDraft.title);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("overloaded"));
    warn.mockRestore();
  });

  it("rebuilds widget params so every parameter is present and in range", async () => {
    const draft = withCard(WIDGET_INDEX, {
      type: "visual",
      caption: "Play with it",
      visual: {
        kind: "widget",
        widgetId: "rc-filter",
        params: [
          { name: "c_uf", value: 5000 },
          { name: "bogus", value: 1 },
        ],
      },
    });
    const lesson = await generateLesson(createFakeAi([draft, noCorrections]), spec);
    expect(lesson.cards[WIDGET_INDEX]).toMatchObject({
      visual: {
        kind: "widget",
        widgetId: "rc-filter",
        params: [
          { name: "r_ohm", value: 1000 },
          { name: "c_uf", value: 100 },
        ],
      },
    });
  });

  it("asks for the lesson with the model-facing schema and the section's system prompt", async () => {
    const seen: { kind: string; system: string }[] = [];
    const inner = createFakeAi([validDraft, noCorrections]);
    const ai: Ai = {
      structured: (req) => {
        seen.push({ kind: req.kind, system: req.system });
        return inner.structured(req);
      },
      stream: inner.stream,
    };
    await generateLesson(ai, spec);
    expect(seen[0].system).toContain("Spark");
    expect(seen[0].system).toContain("rc-filter");
  });
});

describe("generateLesson with an unusable reply", () => {
  it("asks for the lesson in json mode", async () => {
    const ai = createFakeAi([validDraft, { corrections: [] }]);
    await generateLesson(ai, spec);
    expect(ai.calls[0]).toMatchObject({ kind: "drop", mode: "json" });
    expect(ai.calls[1].mode).toBeUndefined();
  });

  it("retries once when the first reply is not usable JSON, saying what was wrong", async () => {
    const ai = createFakeAi([new AiOutputError("Claude returned invalid JSON for the drop request."), validDraft, { corrections: [] }]);
    const lesson = await generateLesson(ai, spec);
    expect(LessonSchema.safeParse(lesson).success).toBe(true);
    expect(ai.calls.map((c) => c.kind)).toEqual(["drop", "drop", "factcheck"]);
    expect(ai.calls[1].user).toContain("could not be read");
    expect(ai.calls[1].user).toContain("invalid JSON");
  });

  it("gives up when the retry is unusable too", async () => {
    const ai = createFakeAi([new AiOutputError("bad"), new AiOutputError("bad again")]);
    await expect(generateLesson(ai, spec)).rejects.toThrow("bad again");
    expect(ai.calls).toHaveLength(2);
  });

  it("does not retry other failures, such as an API error", async () => {
    const ai = createFakeAi([new Error("Claude API error 500")]);
    await expect(generateLesson(ai, spec)).rejects.toThrow("Claude API error 500");
    expect(ai.calls).toHaveLength(1);
  });
});
