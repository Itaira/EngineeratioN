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

  it("disables functions that build large objects or run unbounded work", () => {
    for (const expr of [
      "sum(zeros(20000, 20000)) + x",
      "sum(ones(3000, 3000)) + x",
      "sum(range(0, 1e9)) + x",
      "det(identity(500)) + x",
      "random() * 0 + x",
      "size(matrix([1, 2]))[1] + x",
      "sum(concat([1], [2])) + x",
      "sum(matrixFromFunction(size(1), f(i) = 1)) + x",
      "sum(matrixFromRows(size(1))) + x",
      "sum(matrixFromColumns(size(1))) + x",
      "sum(reshape(size(1), size(1))) + x",
      "det(rotationMatrix(1)) + x",
      "size(setCartesian(size(1), size(1)))[1] + x",
      "size(setPowerset(size(1)))[1] + x",
      "sum(resize([1], [5])) + x",
      "combinations(10, 2) * 0 + x",
    ]) {
      expect(() => samplePlot(expr, 0, 1), expr).toThrow(/is disabled in plot expressions/);
    }
  });

  it("allows factorial and gamma on plain numbers, cheap even for huge arguments", () => {
    const pts = samplePlot("gamma(x + 1)", 0, 5);
    expect(pts).toHaveLength(60);
    expect(pts[59][1]).toBeCloseTo(120, 6);
    const pmf = samplePlot("factorial(10) / (factorial(3) * factorial(7)) * x", 0, 1, 2);
    expect(pmf[1][1]).toBe(120);
    const started = performance.now();
    expect(() => samplePlot("factorial(1e9) * 0 + x", 0, 1)).toThrow(); // Infinity * 0 is NaN on every sample
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("rejects an expression longer than 200 characters", () => {
    const long = `x${"+0".repeat(100)}`; // 201 characters, otherwise harmless
    expect(long).toHaveLength(201);
    expect(() => samplePlot(long, 0, 1)).toThrow(/200 characters/);
    expect(samplePlot(long.slice(0, 199), 0, 1, 2)).toEqual([[0, 0], [1, 1]]);
  });

  it("still plots ordinary expressions", () => {
    for (const expr of ["sin(x)", "exp(-x^2)", "1/(1+x^2)", "abs(x)", "sqrt(x)", "log(x)"]) {
      expect(samplePlot(expr, 0.1, 5), expr).toHaveLength(60);
    }
  });

  it("throws on a range that is empty, reversed or not finite", () => {
    expect(() => samplePlot("x", 1, 1)).toThrow();
    expect(() => samplePlot("x", 2, 1)).toThrow();
    expect(() => samplePlot("x", 0, Infinity)).toThrow();
  });
});
