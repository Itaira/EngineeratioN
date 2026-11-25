import { describe, expect, it } from "vitest";
import { COURSES, getCourse, getTopic } from "./index";
import { WIDGET_IDS } from "@/lib/widgets/registry";

const ids = [
  "harmonic-analysis",
  "complex-functions",
  "probability-statistics",
  "quantum-solid-state",
  "circuits-linear-systems",
];
const allTopicIds = COURSES.flatMap((c) => c.topics.map((t) => t.id));

describe("current courses", () => {
  for (const id of ids) {
    it(`${id} is well formed`, () => {
      const c = getCourse(id)!;
      expect(c).not.toBeNull();
      expect(c.term).toBe(3);
      expect(c.topics.length).toBeGreaterThanOrEqual(8);
      expect(c.topics.length).toBeLessThanOrEqual(15);
      const units = c.topics.map((t) => t.unit);
      expect(units).toEqual([...units].sort((a, b) => a - b));
      expect(Math.max(...units)).toBe(c.maxUnit);
      expect(c.topics.every((t) => t.hebrewTerms.length >= 2 && t.hebrewTerms.length <= 4)).toBe(true);
      expect(c.topics.every((t) => t.id.startsWith(`${id}/`))).toBe(true);
      expect(c.topics.every((t) => t.widgets.every((w) => WIDGET_IDS.includes(w)))).toBe(true);
    });
  }

  it("has unique topic ids and the expected widgets", () => {
    expect(new Set(allTopicIds).size).toBe(allTopicIds.length);
    expect(getTopic("harmonic-analysis/fourier-series-basics")!.topic.widgets).toContain("fourier-series");
    expect(
      getCourse("circuits-linear-systems")!.topics.some((t) => t.widgets.includes("rlc-resonance")),
    ).toBe(true);
  });

  it("returns null for unknown ids", () => {
    expect(getCourse("nope")).toBeNull();
    expect(getTopic("nope/x")).toBeNull();
  });
});
