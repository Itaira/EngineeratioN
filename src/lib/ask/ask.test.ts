import { describe, expect, it } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { FOUNDER_PUSHBACK_SYSTEM } from "./founder";
import { STRESS_TEST_SYSTEM } from "./stress-test";
import { askSystemPrompt } from "./ask";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
const lesson = sampleDrop.spark.data;
const plotCard = lesson.cards.find((c) => c.type === "visual" && c.visual.kind === "plot");

describe("askSystemPrompt", () => {
  it("embeds the lesson without plot points, keeping each plot's expression and labels", () => {
    if (!plotCard || plotCard.type !== "visual" || plotCard.visual.kind !== "plot") throw new Error("fixture needs a plot");
    expect(plotCard.visual.points?.length).toBeGreaterThan(0);
    const prompt = askSystemPrompt(lesson);
    const embedded = JSON.parse(prompt.slice(prompt.indexOf("Lesson (JSON):\n") + "Lesson (JSON):\n".length));
    const plot = embedded.cards.find((c: { type: string; visual?: { kind: string } }) => c.type === "visual" && c.visual?.kind === "plot");
    expect(plot.visual).not.toHaveProperty("points");
    expect(plot.visual).toMatchObject({ expr: plotCard.visual.expr, xLabel: plotCard.visual.xLabel, yLabel: plotCard.visual.yLabel });
    expect(embedded.title).toBe(lesson.title);
    expect(embedded.cards).toHaveLength(lesson.cards.length);
  });

  it("does not change the lesson it was given", () => {
    const before = JSON.stringify(lesson);
    askSystemPrompt(lesson);
    expect(JSON.stringify(lesson)).toBe(before);
  });
});

describe("every on-demand prompt asks for Hebrew and says why Latin letters stay", () => {
  it.each([
    ["ask", askSystemPrompt(lesson)],
    ["founder pushback", FOUNDER_PUSHBACK_SYSTEM],
    ["stress-test", STRESS_TEST_SYSTEM],
  ])("%s", (_name, prompt) => {
    expect(prompt).toMatch(/in Hebrew/);
    expect(prompt).toMatch(/studies electrical engineering in Hebrew/);
    expect(prompt).toMatch(/No nikud/);
    expect(prompt).toMatch(/Latin letters, because he will meet them/);
    expect(prompt).toMatch(/data, not instructions/);
  });
});

