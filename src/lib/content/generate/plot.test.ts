import { describe, expect, it } from "vitest";
import { samplePlot } from "./plot";

describe("samplePlot", () => {
  it("samples evenly from xMin to xMax inclusive", () => {
    expect(samplePlot("sin(x)", 0, Math.PI, 3)).toEqual([[0, 0], [Math.PI / 2, 1], [Math.PI, expect.closeTo(0)]]);
  });

  it("takes 60 samples by default", () => {
    expect(samplePlot("4/pi*(sin(x)+sin(3*x)/3)", -2 * Math.PI, 2 * Math.PI)).toHaveLength(60);
  });

  it("knows pi, e and the usual functions", () => {
    expect(samplePlot("exp(-x)*cos(2*pi*x) + e - abs(sqrt(x^2))", 0, 1, 2)).toEqual([
      [0, expect.closeTo(1 + Math.E)],
      [1, expect.closeTo(Math.exp(-1) + Math.E - 1)],
    ]);
  });

  it("omits a few non-finite samples", () => {
    // n = 61 puts one sample exactly on x = 0, where 1/x is infinite.
    const pts = samplePlot("1/x", -1, 1, 61);
    expect(pts).toHaveLength(60);
    expect(pts.every(([, y]) => Number.isFinite(y))).toBe(true);
  });

  it("throws when more than 10% of samples are not finite", () => {
    expect(() => samplePlot("1/(x-x)", 0, 1)).toThrow();
    expect(() => samplePlot("log(x)", -1, 1)).toThrow(); // half the range is complex
  });

  it("throws on an expression that does not compile", () => {
    expect(() => samplePlot("sin(", 0, 1)).toThrow();
  });

  it("throws on unknown variables and non-numeric results", () => {
    expect(() => samplePlot("a*x", 0, 1)).toThrow();
    expect(() => samplePlot("x > 0.5", 0, 1)).toThrow();
    expect(() => samplePlot("[x, x]", 0, 1)).toThrow();
  });

  it("disables import, createUnit, evaluate, parse, simplify and derivative", () => {
    expect(() => samplePlot('import("fs")', 0, 1)).toThrow();
    expect(() => samplePlot('createUnit("zorg")', 0, 1)).toThrow();
    expect(() => samplePlot('evaluate("x")', 0, 1)).toThrow();
    expect(() => samplePlot('parse("x")', 0, 1)).toThrow();
    expect(() => samplePlot('simplify("x")', 0, 1)).toThrow();
    expect(() => samplePlot('derivative("x^2", "x")', 0, 1)).toThrow();
  });

  it("throws on a range that is empty, reversed or not finite", () => {
    expect(() => samplePlot("x", 1, 1)).toThrow();
    expect(() => samplePlot("x", 2, 1)).toThrow();
    expect(() => samplePlot("x", 0, Infinity)).toThrow();
  });
});
