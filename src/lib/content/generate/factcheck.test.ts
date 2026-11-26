import { describe, expect, it } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import type { Card, LessonDraft } from "@/lib/content/schema";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { factCheck } from "./factcheck";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture spark must be ok");
const { title, teaser, minutes, cards } = sampleDrop.spark.data;
// Cards: 0 hook, 1 idea, 2 analogy, 3 plot, 4 widget, 5 quiz, 6 realworld, 7 deeper.
const draft: LessonDraft = { title, teaser, minutes, cards };
const withStat: LessonDraft = {
  ...draft,
  cards: draft.cards.map((c, i) =>
    i === 3 ? { type: "visual", caption: "Big number", visual: { kind: "stat", value: "1 GHz", label: "clock" } } : c,
  ),
};

type Fix = { cardIndex: number; field: string; newValue: string; reason: string };
const fix = (cardIndex: number, field: string, newValue: string): Fix => ({ cardIndex, field, newValue, reason: "r" });
const run = (d: LessonDraft, corrections: Fix[]) => factCheck(createFakeAi([{ corrections }]), d);
const card = <T extends Card["type"]>(d: LessonDraft, i: number) => d.cards[i] as Extract<Card, { type: T }>;

describe("factCheck", () => {
  it("makes one factcheck call that shows every card with its index", async () => {
    const ai = createFakeAi([{ corrections: [] }]);
    const out = await factCheck(ai, draft);
    expect(ai.calls.map((c) => c.kind)).toEqual(["factcheck"]);
    expect(ai.calls[0].user).toContain(draft.title);
    draft.cards.forEach((c, i) => {
      expect(ai.calls[0].user).toContain(`[${i}] ${c.type}`);
    });
    expect(out).toEqual({ draft, corrections: 0 });
  });

  it("applies corrections to every allowed text field", async () => {
    const out = await run(withStat, [
      fix(0, "text", "hook fixed"),
      fix(1, "title", "idea title fixed"),
      fix(1, "text", "idea text fixed"),
      fix(1, "formula", "x^2"),
      fix(2, "text", "analogy fixed"),
      fix(3, "caption", "caption fixed"),
      fix(3, "visual.value", "2 GHz"),
      fix(3, "visual.label", "clock rate"),
      fix(5, "question", "question fixed"),
      fix(5, "explanation", "explanation fixed"),
      fix(6, "title", "realworld title fixed"),
      fix(6, "text", "realworld text fixed"),
    ]);
    expect(out.corrections).toBe(12);
    expect(card<"hook">(out.draft, 0).text).toBe("hook fixed");
    expect(card<"idea">(out.draft, 1)).toMatchObject({ title: "idea title fixed", text: "idea text fixed", formula: "x^2" });
    expect(card<"analogy">(out.draft, 2).text).toBe("analogy fixed");
    expect(card<"visual">(out.draft, 3)).toEqual({
      type: "visual",
      caption: "caption fixed",
      visual: { kind: "stat", value: "2 GHz", label: "clock rate" },
    });
    expect(card<"quiz">(out.draft, 5)).toMatchObject({ question: "question fixed", explanation: "explanation fixed" });
    expect(card<"realworld">(out.draft, 6)).toMatchObject({ title: "realworld title fixed", text: "realworld text fixed" });
  });

  it("ignores out-of-range indexes, unknown fields and fields the card type does not allow", async () => {
    const out = await run(withStat, [
      fix(-1, "text", "x"),
      fix(8, "text", "x"),
      fix(1.5, "text", "x"),
      fix(0, "emoji", "x"),
      fix(0, "title", "x"), // hooks have no title
      fix(2, "title", "x"), // analogies have no title
      fix(4, "visual.value", "x"), // widget, not stat
      fix(4, "visual.widgetId", "x"),
      fix(5, "options", "x"),
      fix(5, "answerIndex", "2"),
      fix(5, "text", "x"),
      fix(7, "links", "x"),
      fix(3, "visual.kind", "plot"),
      fix(3, "type", "hook"),
    ]);
    expect(out).toEqual({ draft: withStat, corrections: 0 });
  });

  it("does not fill a null formula, which would be adding rather than correcting", async () => {
    const noFormula: LessonDraft = {
      ...draft,
      cards: draft.cards.map((c) => (c.type === "idea" ? { ...c, formula: null } : c)),
    };
    const out = await run(noFormula, [fix(1, "formula", "E = mc^2")]);
    expect(out).toEqual({ draft: noFormula, corrections: 0 });
  });

  it("does not count a correction that changes nothing", async () => {
    const out = await run(draft, [fix(0, "text", card<"hook">(draft, 0).text)]);
    expect(out.corrections).toBe(0);
  });

  it("never mutates the draft it was given", async () => {
    const before = structuredClone(withStat);
    await run(withStat, [fix(0, "text", "changed"), fix(3, "visual.value", "9")]);
    expect(withStat).toEqual(before);
  });

  it("with a validator, keeps each correction only if the draft still passes after it, in order", async () => {
    const seen: string[] = [];
    const keep = (d: LessonDraft) => {
      seen.push(card<"hook">(d, 0).text);
      return !card<"hook">(d, 0).text.includes("bad") && !card<"analogy">(d, 2).text.includes("bad");
    };
    const ai = createFakeAi([{ corrections: [fix(0, "text", "good hook"), fix(2, "text", "bad analogy"), fix(0, "text", "bad hook"), fix(6, "title", "Good title")] }]);
    const out = await factCheck(ai, draft, keep);
    expect(out.corrections).toBe(2);
    expect(card<"hook">(out.draft, 0).text).toBe("good hook");
    expect(card<"analogy">(out.draft, 2).text).toBe(card<"analogy">(draft, 2).text);
    expect(card<"realworld">(out.draft, 6).title).toBe("Good title");
    // Each candidate is checked on top of the corrections kept so far.
    expect(seen).toEqual(["good hook", "good hook", "bad hook", "good hook"]);
  });
});
