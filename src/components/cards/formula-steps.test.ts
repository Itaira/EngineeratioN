import { describe, expect, it } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { sampleDropHe } from "@/test/fixtures/sample-drop-he";
import { planSteps, splitFormula, splitPieces } from "./formula-steps";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
const idea = sampleDrop.spark.data.cards.find((c) => c.type === "idea")!;
if (idea.type !== "idea" || !idea.formula) throw new Error("fixture");
if (sampleDropHe.spark.status !== "ok") throw new Error("fixture");
const ideaHe = sampleDropHe.spark.data.cards.find((c) => c.type === "idea")!;
if (ideaHe.type !== "idea" || !ideaHe.formula) throw new Error("fixture");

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

  describe("in Hebrew", () => {
    it("cuts a Hebrew sentence into pieces, verbatim and in order", () => {
      const pieces = splitPieces(ideaHe.text);
      expect(pieces.join(" ")).toBe(ideaHe.text);
      expect(pieces).toEqual([
        "כל אות מחזורי",
        "הוא סכום של סינוסים,",
        "בכפולות של התדר הבסיסי שלו.",
        "לכל הרמוניה יש גובה משלה.",
        "מחברים מספיק מהן ובונים את האות מחדש.",
      ]);
    });

    it("lights the same terms from Hebrew cue words, prefixes included", () => {
      const steps = planSteps(splitFormula(ideaHe.formula!), splitPieces(ideaHe.text));
      expect(steps.map((s) => s.lit)).toEqual([[0], [3], [4], [2, 4], []]);
      expect(steps.map((s) => s.cue)).toEqual(["אות", "סכום", "בכפולות", "גובה", null]);
    });

    it("does not take a word that merely contains a cue (מאות is not a signal, גלגל is not a wave)", () => {
      const parts = splitFormula("f(t)=\\sum_{k}\\sin(kt)");
      const steps = planSteps(parts, ["יש מאות גלגלים כאן.", "וזה הסוף."]);
      expect(steps[0]).toEqual({ caption: "יש מאות גלגלים כאן.", lit: [], cue: null });
    });

    it("still steps through a Hebrew sentence that names no term, in pieces", () => {
      const text = "הנוסחה הזאת מתארת משהו שקורה כל יום במעבדה ובכל מקום אחר שבו עובדים מהנדסים עם ציוד מדידה";
      const pieces = splitPieces(text);
      expect(pieces.length).toBeGreaterThan(1);
      expect(pieces.join(" ")).toBe(text);
      const steps = planSteps(splitFormula("V=IR"), pieces);
      expect(steps).toHaveLength(pieces.length);
      expect(steps.every((s) => s.lit.length === 0)).toBe(true);
    });
  });
});
