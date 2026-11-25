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

const mandatoryByTerm: Record<number, string[]> = {
  1: ["calculus-1", "python", "linear-algebra", "physics-1"],
  2: ["ode", "calculus-2", "physics-2", "digital-logic"],
  3: ["physics-lab"],
  4: ["em-fields", "signals-systems", "pde", "random-signals-noise", "data-structures-algorithms", "electronic-devices"],
  5: ["analog-circuits", "digital-circuits", "control", "wave-transmission", "electronics-lab"],
};
const trackIds = [
  "communications",
  "signal-processing",
  "control-track",
  "computers",
  "power",
  "electro-optics",
  "electromagnetics-radiation",
  "devices-nanoelectronics",
  "analog-ic",
  "space-systems",
];
const extraIds = [
  "version-control",
  "datasheets",
  "pcb-design",
  "fpga-hdl",
  "embedded-systems",
  "test-equipment",
  "chip-fabrication",
  "ml-basics",
  "power-electronics-ev",
  "rf-5g",
];

function checkShape(id: string) {
  const c = getCourse(id)!;
  expect(c).not.toBeNull();
  const units = c.topics.map((t) => t.unit);
  expect(units).toEqual([...units].sort((a, b) => a - b));
  expect(Math.max(...units)).toBe(c.maxUnit);
  expect(c.topics.every((t) => t.id.startsWith(`${id}/`))).toBe(true);
  expect(c.topics.every((t) => t.brief.length > 0 && t.title.length > 0)).toBe(true);
  expect(c.topics.every((t) => t.widgets.every((w) => WIDGET_IDS.includes(w)))).toBe(true);
  return c;
}

describe("rest of the degree", () => {
  for (const [term, list] of Object.entries(mandatoryByTerm)) {
    for (const id of list) {
      it(`${id} is a mandatory term ${term} course`, () => {
        const c = checkShape(id);
        expect(c.kind).toBe("mandatory");
        expect(c.term).toBe(Number(term));
        expect(c.nameHe.length).toBeGreaterThan(0);
        if (id === "physics-lab") {
          expect(c.topics.length).toBeGreaterThanOrEqual(4);
          expect(c.topics.length).toBeLessThanOrEqual(6);
        } else {
          expect(c.topics.length).toBeGreaterThanOrEqual(8);
          expect(c.topics.length).toBeLessThanOrEqual(12);
        }
      });
    }
  }

  for (const id of trackIds) {
    it(`${id} is a track course`, () => {
      const c = checkShape(id);
      expect(c.kind).toBe("track");
      expect(c.term).toBeNull();
      expect(c.track).toBeTruthy();
      expect(c.nameHe.length).toBeGreaterThan(0);
      expect(c.topics.length).toBeGreaterThanOrEqual(4);
      expect(c.topics.length).toBeLessThanOrEqual(6);
    });
  }

  for (const id of extraIds) {
    it(`${id} is an industry extra`, () => {
      const c = checkShape(id);
      expect(c.kind).toBe("extra");
      expect(c.term).toBeNull();
      expect(c.track).toBeNull();
      expect(c.nameHe).toBe("");
      expect(c.topics.length).toBeGreaterThanOrEqual(5);
      expect(c.topics.length).toBeLessThanOrEqual(8);
    });
  }

  it("has unique course ids and unique topic ids across everything", () => {
    const courseIds = COURSES.map((c) => c.id);
    expect(new Set(courseIds).size).toBe(courseIds.length);
    expect(new Set(allTopicIds).size).toBe(allTopicIds.length);
    expect(courseIds.length).toBe(5 + 20 + trackIds.length + extraIds.length);
  });

  it("holds at least 250 topics and puts widgets on the right topics", () => {
    expect(allTopicIds.length).toBeGreaterThanOrEqual(250);
    expect(getTopic("signals-systems/sampling")!.topic.widgets).toContain("sampling-aliasing");
    expect(getTopic("signals-systems/convolution")!.topic.widgets).toContain("convolution");
    expect(getTopic("random-signals-noise/gaussian-noise")!.topic.widgets).toContain("distribution");
  });
});
