import { describe, expect, it } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";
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
