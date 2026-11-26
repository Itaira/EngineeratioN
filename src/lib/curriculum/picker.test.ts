import { describe, expect, it } from "vitest";
import { getCourse, getTopic, COURSES } from "./index";
import { courseBucket, markerFor, pickSparkTopic, seededRng } from "./picker";
import { DEFAULT_COURSE_IDS, DEFAULT_SEMESTER_START, type Progress } from "@/lib/progress/types";

const today = "2026-11-26";
const settings = { currentCourseIds: DEFAULT_COURSE_IDS, markers: {}, semesterStart: DEFAULT_SEMESTER_START };
const fresh = (): Progress => ({
  completed: {},
  topics: {},
  streak: { current: 0, best: 0, lastActive: null, freezeWeek: null },
  requestedTopicId: null,
  settings: { ...settings, markers: {} },
});

describe("markerFor", () => {
  it("follows the week of the semester", () => {
    expect(markerFor(getCourse("circuits-linear-systems")!, settings, today)).toBe(5);
    expect(markerFor(getCourse("harmonic-analysis")!, settings, today)).toBe(2);
  });
  it("prefers an explicit marker and clamps the week to 1..13", () => {
    const c = getCourse("circuits-linear-systems")!;
    expect(markerFor(c, { ...settings, markers: { [c.id]: { unit: 8, setOn: today } } }, today)).toBe(8);
    expect(markerFor(c, settings, "2026-10-01")).toBe(1);
    expect(markerFor(c, settings, "2027-06-01")).toBe(c.maxUnit);
  });
});

describe("markerFor with a marker he set", () => {
  const circuits = getCourse("circuits-linear-systems")!; // maxUnit 13: one unit a week
  const harmonic = getCourse("harmonic-analysis")!; // maxUnit 3
  const at = (course: typeof circuits, unit: number, setOn: string, on: string) =>
    markerFor(course, { ...settings, markers: { [course.id]: { unit, setOn } } }, on);

  it("keeps advancing at the course's pace from the day it was set", () => {
    expect(circuits.maxUnit).toBe(13);
    expect(at(circuits, 8, "2026-11-26", "2026-11-26")).toBe(8);
    expect(at(circuits, 8, "2026-11-26", "2026-12-02")).toBe(8); // six days: no full week yet
    expect(at(circuits, 8, "2026-11-26", "2026-12-03")).toBe(9);
    expect(at(circuits, 8, "2026-11-26", "2026-12-17")).toBe(11);
  });

  it("rounds a fractional advance up to a whole unit", () => {
    expect(harmonic.maxUnit).toBe(3);
    // 3 weeks * 3/13 = 0.69 of a unit
    expect(at(harmonic, 1, "2026-11-01", "2026-11-22")).toBe(2);
    expect(at(harmonic, 1, "2026-11-01", "2026-11-01")).toBe(1);
  });

  it("stays within 1..maxUnit, and never goes back for a date before it was set", () => {
    expect(at(circuits, 12, "2026-11-26", "2027-03-01")).toBe(13);
    expect(at(circuits, 5, "2026-11-26", "2026-11-01")).toBe(5);
  });
});

describe("courseBucket", () => {
  it("puts a mandatory course at the current term that he is not taking (Physics Lab) in preview", () => {
    const p = fresh();
    expect(getCourse("physics-lab")!.term).toBe(3);
    expect(courseBucket(getCourse("physics-lab")!, p)).toBe("preview");
    expect(courseBucket(getCourse("calculus-1")!, p)).toBe("review");
    expect(courseBucket(getCourse("harmonic-analysis")!, p)).toBe("current");
    expect(courseBucket(getCourse("signals-systems")!, p)).toBe("preview");
    expect(courseBucket(COURSES.find((c) => c.kind === "track")!, p)).toBe("preview");
    expect(courseBucket(COURSES.find((c) => c.kind === "extra")!, p)).toBe("extra");
  });

  it("lets the picker reach Physics Lab through the preview bucket", () => {
    const p = fresh();
    const lab = getCourse("physics-lab")!;
    for (const c of COURSES) {
      if (c.id === lab.id) continue;
      for (const t of c.topics) p.topics[t.id] = { dropDate: "2026-11-01", done: false };
    }
    const r = pickSparkTopic({ progress: p, today, rng: seededRng("lab") });
    expect(r.course.id).toBe(lab.id);
    expect(r.bucket).toBe("preview");
  });
});

describe("seededRng", () => {
  it("is deterministic and in [0,1)", () => {
    const a = seededRng("x");
    const b = seededRng("x");
    const xs = Array.from({ length: 50 }, () => a());
    expect(xs).toEqual(Array.from({ length: 50 }, () => b()));
    expect(xs.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(seededRng("y")()).not.toBe(seededRng("x")());
  });
});

describe("pickSparkTopic", () => {
  it("returns an unserved requested topic", () => {
    const id = "complex-functions/" + getCourse("complex-functions")!.topics[0].id.split("/")[1];
    const p = { ...fresh(), requestedTopicId: id };
    const r = pickSparkTopic({ progress: p, today, rng: seededRng("r") });
    expect(r.bucket).toBe("requested");
    expect(r.topic.id).toBe(id);
  });

  it("ignores an invalid or already served request", () => {
    const id = COURSES[0].topics[0].id;
    for (const p of [
      { ...fresh(), requestedTopicId: "nope/none" },
      { ...fresh(), requestedTopicId: id, topics: { [id]: { dropDate: "2026-11-01", done: true } } },
    ]) {
      expect(pickSparkTopic({ progress: p, today, rng: seededRng("r") }).bucket).not.toBe("requested");
    }
  });

  it("draws buckets near their weights", () => {
    const rng = seededRng("weights");
    const n = 2000;
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const { bucket } = pickSparkTopic({ progress: fresh(), today, rng });
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    const want = { current: 0.5, review: 0.2, preview: 0.15, extra: 0.15 };
    for (const [k, w] of Object.entries(want)) expect(Math.abs((counts[k] ?? 0) / n - w)).toBeLessThan(0.04);
    expect(counts.requested).toBeUndefined();
  });

  it("never picks a current topic beyond the marker", () => {
    const rng = seededRng("marker");
    for (let i = 0; i < 500; i++) {
      const r = pickSparkTopic({ progress: fresh(), today, rng });
      if (r.bucket === "current") {
        expect(r.topic.unit).toBeLessThanOrEqual(markerFor(r.course, settings, today));
      }
    }
  });

  it("prefers the last three units up to the marker", () => {
    const rng = seededRng("pref");
    for (let i = 0; i < 300; i++) {
      const r = pickSparkTopic({ progress: fresh(), today, rng });
      if (r.bucket === "current") {
        expect(r.topic.unit).toBeGreaterThanOrEqual(markerFor(r.course, settings, today) - 2);
      }
    }
  });

  it("never returns a served topic while unserved ones remain", () => {
    const p = fresh();
    const rng = seededRng("served");
    for (let i = 0; i < 300; i++) {
      const r = pickSparkTopic({ progress: p, today, rng });
      expect(p.topics[r.topic.id]).toBeUndefined();
      p.topics[r.topic.id] = { dropDate: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`, done: false };
    }
  });

  it("gives current no draws when all current topics are served, and renormalizes", () => {
    const p = fresh();
    for (const id of DEFAULT_COURSE_IDS) {
      for (const t of getCourse(id)!.topics) p.topics[t.id] = { dropDate: "2026-11-01", done: true };
    }
    const rng = seededRng("empty");
    const counts: Record<string, number> = {};
    const n = 2000;
    for (let i = 0; i < n; i++) {
      const { bucket } = pickSparkTopic({ progress: p, today, rng });
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    expect(counts.current).toBeUndefined();
    // 0.2 / 0.5 = 0.4, 0.15 / 0.5 = 0.3
    expect(Math.abs(counts.review / n - 0.4)).toBeLessThan(0.04);
    expect(Math.abs(counts.preview / n - 0.3)).toBeLessThan(0.04);
    expect(Math.abs(counts.extra / n - 0.3)).toBeLessThan(0.04);
  });

  it("falls back to the least recently served topic when everything is served", () => {
    const p = fresh();
    COURSES.forEach((c) => c.topics.forEach((t) => (p.topics[t.id] = { dropDate: "2026-11-20", done: true })));
    const oldest = COURSES[3].topics[2].id;
    p.topics[oldest] = { dropDate: "2026-01-05", done: true };
    const r = pickSparkTopic({ progress: p, today, rng: seededRng("all") });
    expect(r.topic.id).toBe(oldest);
    expect(getTopic(oldest)!.course.id).toBe(r.course.id);
  });
});
