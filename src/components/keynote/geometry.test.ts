import { describe, expect, it } from "vitest";
import { logicDrawing, smoothPath } from "./geometry";

/** The end point of every segment of a path, in order (the move first). */
const nodes = (d: string) =>
  d
    .split(/(?=[MC])/)
    .map((seg) => seg.slice(1).trim().split(/[\s,]+/).map(Number))
    .map((n) => [n[n.length - 2], n[n.length - 1]]);

/** Every number in a path: control points and end points. */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("smoothPath", () => {
  it("passes through every point, in order", () => {
    const pts: [number, number][] = [[0, 10], [10, 30], [20, 25], [30, 60], [40, 5]];
    expect(nodes(smoothPath(pts))).toEqual(pts);
  });

  it("never overshoots a flat run or a step (monotone between points)", () => {
    const pts: [number, number][] = [[0, 100], [10, 100], [20, 100], [21, 20], [30, 20], [40, 20]];
    const ys = numbers(smoothPath(pts)).filter((_, i) => i % 2 === 1);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(20);
  });

  it("joins two points with a straight line", () => {
    expect(smoothPath([[0, 0], [10, 10]])).toBe("M0.0 0.0L10.0 10.0");
  });
});

describe("logicDrawing", () => {
  it("lights one step per quest done, and nothing when none are", () => {
    const none = logicDrawing(0, 25);
    expect(none.strokes.some((s) => s.strength === 1)).toBe(false);
    const some = logicDrawing(5, 25);
    expect(some.strokes.filter((s) => s.strength === 1)).toHaveLength(1);
    // The trigger cursor stands where the capture has reached.
    expect(some.dots![0].x).toBeCloseTo(8 + (5 * (360 - 16)) / 25, 5);
    // All done: the whole trace captured, nothing left waiting (the lit trace and the cursor).
    expect(logicDrawing(25, 25).strokes.map((s) => s.strength)).toEqual([1, 0.5]);
  });
});
