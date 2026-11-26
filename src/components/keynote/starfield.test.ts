import { describe, expect, it } from "vitest";
import { COURSES } from "@/lib/curriculum";
import { countWord, longDay } from "./words";
import { NUDGE_X, NUDGE_Y, SKY_H, SKY_W, constellationShape, skyLayout, type ConstellationShape, type ConstellationStar } from "./starfield";

describe("skyLayout", () => {
  const sky = skyLayout(COURSES);

  it("places every topic of the degree once, inside the sky", () => {
    const stars = sky.flatMap((c) => c.stars);
    expect(stars).toHaveLength(COURSES.reduce((n, c) => n + c.topics.length, 0));
    expect(new Set(stars.map((s) => s.id)).size).toBe(stars.length);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(SKY_W);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(SKY_H);
      expect(s.glint).toBeGreaterThanOrEqual(0.4);
      expect(s.glint).toBeLessThanOrEqual(1);
    }
  });

  it("is the same on every call (server and client agree)", () => {
    expect(skyLayout(COURSES)).toEqual(sky);
  });
});

describe("constellationShape", () => {
  const COLUMNS = 6;
  const CELL = 44; // the narrowest a tap cell gets
  const shapes = COURSES.map((c) => ({ id: c.id, n: c.topics.length, shape: constellationShape(c.id, c.topics.length, COLUMNS) }));
  const centre = (s: ConstellationStar) => [(s.col + 0.5 + s.fx) * CELL, (s.row + 0.5) * CELL + s.dy];

  it("gives the same course the same shape every time", () => {
    for (const { id, n, shape } of shapes) expect(constellationShape(id, n, COLUMNS)).toEqual(shape);
  });

  it("gives different courses different shapes", () => {
    const outline = (s: ConstellationShape) => s.stars.map((p) => `${p.row}:${p.col}`).join(" ");
    expect(new Set(shapes.map((s) => outline(s.shape))).size).toBe(shapes.length);
    expect(outline(constellationShape("a", 12, COLUMNS))).not.toBe(outline(constellationShape("b", 12, COLUMNS)));
  });

  it("puts one star per topic, each inside its box, each in its own cell, each a step from the one before", () => {
    for (const { n, shape } of shapes) {
      expect(shape.stars).toHaveLength(n);
      expect(new Set(shape.stars.map((s) => `${s.row}:${s.col}`)).size).toBe(n);
      expect(Math.min(...shape.stars.map((s) => s.row))).toBe(0);
      expect(Math.max(...shape.stars.map((s) => s.row))).toBe(shape.rows - 1);
      shape.stars.forEach((s, i) => {
        expect(s.col).toBeGreaterThanOrEqual(0);
        expect(s.col).toBeLessThan(COLUMNS);
        expect(Math.abs(s.fx)).toBeLessThanOrEqual(NUDGE_X);
        expect(Math.abs(s.dy)).toBeLessThanOrEqual(NUDGE_Y);
        const [x, y] = centre(s);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(COLUMNS * CELL);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(shape.rows * CELL);
        if (i > 0) {
          const p = shape.stars[i - 1];
          expect(Math.max(Math.abs(p.row - s.row), Math.abs(p.col - s.col))).toBe(1);
        }
      });
    }
  });

  it("never lets two stars overlap (the largest, a lit star, is 15px across)", () => {
    for (const { shape } of shapes) {
      const c = shape.stars.map(centre);
      for (let i = 0; i < c.length; i++)
        for (let j = i + 1; j < c.length; j++) expect(Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1])).toBeGreaterThan(20);
    }
  });

  it("handles an empty course and a single topic", () => {
    expect(constellationShape("x", 0, COLUMNS).stars).toEqual([]);
    expect(constellationShape("x", 1, COLUMNS).rows).toBe(1);
  });
});

describe("words", () => {
  it("writes one out and counts from two in digits (Hebrew number words carry gender)", () => {
    expect(countWord(5, "כתבה אחת", "כתבות")).toBe("5 כתבות");
    expect(countWord(1, "רעיון אחד", "רעיונות")).toBe("רעיון אחד");
    expect(countWord(25, "משימה אחת", "משימות")).toBe("25 משימות");
  });

  it("writes a long day in Hebrew", () => {
    expect(longDay("2026-11-26")).toBe("יום חמישי, 26 בנובמבר");
  });
});
