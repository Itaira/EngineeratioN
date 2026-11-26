import { describe, expect, it } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { planSteps, splitFormula, splitPieces } from "./formula-steps";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
const idea = sampleDrop.spark.data.cards.find((c) => c.type === "idea")!;
if (idea.type !== "idea" || !idea.formula) throw new Error("fixture");

describe("formula steps", () => {
  it("splits the sample formula into its terms at the top level", () => {
    expect(splitFormula(idea.formula!).map((p) => p.tex)).toEqual([
      "f(t)",
      "=",
      "\\frac{4}{\\pi}",
      "\\sum_{k=0}^{\\infty}",
      "\\frac{\\sin\\big((2k+1)t\\big)}{2k+1}",
    ]);
  });

  it("keeps brackets, \\left…\\right and a lone term whole, and gives up on environments", () => {
    expect(splitFormula("x(t)=A\\cos(\\omega t+\\phi)").map((p) => p.tex)).toEqual(["x(t)", "=", "A\\cos(\\omega t+\\phi)"]);
    expect(splitFormula("\\left(a+b\\right)^2").map((p) => p.tex)).toEqual(["\\left(a+b\\right)^2"]);
    expect(splitFormula("\\begin{pmatrix}1\\end{pmatrix}")).toHaveLength(1);
  });

  it("cuts the card's own sentence into pieces, verbatim and in order", () => {
    const pieces = splitPieces(idea.text);
    expect(pieces.join(" ")).toBe(idea.text);
    expect(pieces).toEqual([
      "Any repeating signal",
      "is a sum of sines",
      "at multiples of its base frequency.",
      "Each harmonic has its own height.",
      "Add enough of them and you rebuild the signal.",
    ]);
  });

  it("lights the term each piece names, and the whole formula on the last", () => {
    const parts = splitFormula(idea.formula!);
    const steps = planSteps(parts, splitPieces(idea.text));
    expect(steps.map((s) => s.lit)).toEqual([[0], [3], [4], [2, 4], []]);
    expect(steps.map((s) => s.cue)).toEqual(["signal", "sum", "multiples", "height", null]);
  });

  it("lights nothing in particular when a piece names no term", () => {
    const steps = planSteps(splitFormula("V=IR"), ["Ohm was patient.", "It ends here."]);
    expect(steps[0].lit).toEqual([]);
  });
});
