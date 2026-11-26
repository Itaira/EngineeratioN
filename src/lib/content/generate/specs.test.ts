import { describe, expect, it } from "vitest";
import { createFakeAi } from "@/lib/ai/fake";
import type { Ai } from "@/lib/ai/types";
import type { LessonDraft } from "@/lib/content/schema";
import type { Course, Topic } from "@/lib/curriculum/types";
import { WIDGET_IDS, WIDGETS } from "@/lib/widgets/registry";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { generateFounder } from "./founder";
import { lessonSystemPrompt, widgetCatalog, FACTCHECK_SYSTEM } from "./prompts";
import { generateQuest } from "./quest";
import { sparkSpec } from "./spark";
import { WIDER_DOMAINS, widerSpec } from "./wider";

if (sampleDrop.wider.status !== "ok") throw new Error("fixture wider must be ok");
const { title, teaser, minutes, cards } = sampleDrop.wider.data;
/** A valid draft with no plot and no Hebrew gloss, usable for any section. */
const plainDraft: LessonDraft = { title, teaser, minutes, cards };

const topic: Topic = {
  id: "circuits-linear-systems/phasors",
  title: "Phasors",
  titleHe: "פאזורים ועכבה",
  unit: 4,
  brief: "Sinusoids as rotating complex numbers turn differential equations into algebra.",
  hebrewTerms: [
    { en: "phasor", he: "פאזור" },
    { en: "impedance", he: "עכבה" },
  ],
  widgets: ["complex-plane"],
};
const course: Course = {
  id: "circuits-linear-systems",
  name: "Circuits and Linear Systems",
  nameHe: "מעגלים ומערכות ליניאריות",
  kind: "mandatory",
  term: 3,
  track: null,
  maxUnit: 13,
  topics: [topic],
};
const pick = { topic, course, bucket: "current" as const };
const COURSE_NAMES = ["Signals and Systems", "Electronic Devices"];

/** Wraps a fake so tests can read the system prompt of each call. */
function recording(script: unknown[]) {
  const inner = createFakeAi(script);
  const systems: string[] = [];
  const ai: Ai = {
    structured: (req) => {
      systems.push(req.system);
      return inner.structured(req);
    },
    stream: inner.stream,
  };
  return { ai, calls: inner.calls, systems };
}

describe("sparkSpec", () => {
  it("names the course, carries the topic and requires Hebrew when the topic has terms", () => {
    const s = sparkSpec(pick, ["Why op-amps work", "The math of noise"], COURSE_NAMES);
    expect(s).toMatchObject({ section: "spark", label: course.nameHe, topicId: topic.id, requireHebrew: true, currentCourses: COURSE_NAMES });
    for (const piece of [
      topic.title,
      topic.titleHe,
      course.nameHe,
      topic.brief,
      "phasor",
      "פאזור",
      "impedance",
      "עכבה",
      "complex-plane",
      "Why op-amps work",
      "The math of noise",
    ]) {
      expect(s.brief).toContain(piece);
    }
  });

  it("does not require Hebrew for a topic without terms", () => {
    const s = sparkSpec({ topic: { ...topic, hebrewTerms: [], widgets: [] }, course, bucket: "current" }, [], COURSE_NAMES);
    expect(s.requireHebrew).toBe(false);
    expect(s.brief).not.toContain("complex-plane");
  });
});

describe("sparkSpec says where the topic came from", () => {
  const track: Course = { ...course, kind: "track", term: null, track: "Communications" };
  const extra: Course = { ...course, kind: "extra", term: null };
  it.each([
    ["current", course, "a course he is taking now, at about the point his lectures have reached"],
    ["review", course, "a course he already took"],
    ["preview", course, "a course ahead of him in the degree"],
    ["preview", track, "a preview of a specialization track"],
    ["extra", extra, "an industry skill his courses do not teach"],
    ["requested", course, "a topic he asked for"],
  ] as const)("bucket %s (case %#)", (bucket, c, words) => {
    const s = sparkSpec({ topic, course: c, bucket }, [], COURSE_NAMES);
    expect(s.brief).toContain(`Where this topic comes from: ${words}.`);
    expect(s.brief.startsWith("Course:")).toBe(true);
  });
});

describe("the reader in the lesson prompts", () => {
  it("lists the courses he is taking now, from his settings", () => {
    for (const section of ["spark", "wider", "founder"] as const) {
      const p = lessonSystemPrompt(section, COURSE_NAMES);
      expect(p).toContain("is now taking Signals and Systems and Electronic Devices.");
      expect(p).not.toMatch(/harmonic analysis/i);
    }
  });

  it("does not claim any current course when none is set", () => {
    const p = lessonSystemPrompt("spark", []);
    expect(p).not.toContain("is now taking");
    expect(p).toContain("second-year");
  });
});

describe("widerSpec", () => {
  it("has the ten domains of the design", () => {
    expect(WIDER_DOMAINS).toEqual([
      "היסטוריה",
      "כלכלה ופיננסים",
      "פסיכולוגיה",
      "ביולוגיה ורפואה",
      "פילוסופיה",
      "גיאופוליטיקה",
      "אמנות ועיצוב",
      "חלל ופיזיקה",
      "משפט",
      "שפה",
    ]);
  });

  it("rotates one domain a day from 2026-01-01", () => {
    expect(widerSpec("2026-01-01", [], COURSE_NAMES).label).toBe(WIDER_DOMAINS[0]);
    expect(widerSpec("2026-01-02", [], COURSE_NAMES).label).toBe(WIDER_DOMAINS[1]);
    expect(widerSpec("2026-01-10", [], COURSE_NAMES).label).toBe(WIDER_DOMAINS[9]);
    expect(widerSpec("2026-01-11", [], COURSE_NAMES).label).toBe(WIDER_DOMAINS[0]);
    expect(widerSpec("2025-12-31", [], COURSE_NAMES).label).toBe(WIDER_DOMAINS[9]);
  });

  it("has no topic, no Hebrew and lists past titles to avoid", () => {
    const s = widerSpec("2026-11-26", ["The air that feeds half of us"], COURSE_NAMES);
    expect(s).toMatchObject({ section: "wider", topicId: null, requireHebrew: false, currentCourses: COURSE_NAMES });
    expect(s.brief).toContain(s.label);
    expect(s.brief).toContain("The air that feeds half of us");
  });
});

describe("generateFounder", () => {
  it("writes a fact-checked teardown on an even day", async () => {
    const { ai, calls, systems } = recording([{ company: "Mobileye" }, plainDraft, { corrections: [] }]);
    const item = await generateFounder(ai, "2026-01-01", ["How Nvidia bet on graphics"], COURSE_NAMES);
    expect(item.kind).toBe("teardown");
    if (item.kind !== "teardown") return;
    expect(item.company).toBe("Mobileye");
    expect(item.lesson).toMatchObject({ section: "founder", label: "Mobileye", topicId: null });
    expect(calls.map((c) => c.kind)).toEqual(["drop", "drop", "factcheck"]);
    expect(calls[0].user).toContain("How Nvidia bet on graphics");
    expect(systems[0]).toMatch(/hardware or deep-tech/);
    expect(calls[1].user).toContain("Mobileye");
    expect(calls[1].user).toContain("How Nvidia bet on graphics");
    expect(systems[1]).toContain("is now taking Signals and Systems and Electronic Devices.");
  });

  it("writes a problem on an odd day", async () => {
    const problem = { title: "The thirsty greenhouse", scenario: "A farmer waters on a timer.", question: "What first?" };
    const { ai, calls } = recording([problem]);
    const item = await generateFounder(ai, "2026-01-02", ["Old problem"], COURSE_NAMES);
    expect(item).toEqual({ kind: "problem", ...problem });
    expect(calls.map((c) => c.kind)).toEqual(["drop"]);
    expect(calls[0].user).toContain("Old problem");
  });

  it("trims the company name", async () => {
    const { ai } = recording([{ company: "  ASML \n" }, plainDraft, { corrections: [] }]);
    const item = await generateFounder(ai, "2026-01-03", [], COURSE_NAMES);
    expect(item).toMatchObject({ kind: "teardown", company: "ASML", lesson: { label: "ASML" } });
  });
});

describe("generateQuest", () => {
  it("adds an ai id and source and shows the model recent lessons and existing quests", async () => {
    const fromModel = {
      title: "Build a Bode plotter in Python!",
      why: "Plotting your own filters makes the math stick.",
      steps: ["Install numpy and matplotlib", "Plot an RC filter", "Compare with a measurement"],
      resumeBullet: "Wrote a Python tool that plots filter frequency responses.",
      category: "project" as const,
    };
    const ai = createFakeAi([fromModel]);
    const quest = await generateQuest(ai, ["Every wave is a stack of sines"], ["Learn Git"]);
    expect(quest).toEqual({ ...fromModel, id: "ai/build-a-bode-plotter-in-python", source: "ai" });
    expect(ai.calls[0].kind).toBe("drop");
    expect(ai.calls[0].user).toContain("Every wave is a stack of sines");
    expect(ai.calls[0].user).toContain("Learn Git");
  });
});

describe("generateQuest with a Hebrew title", () => {
  const hebrew = (title: string) => ({
    title,
    why: "בניית כלי משלכם הופכת את החומר למוחשי.",
    steps: ["התקינו Python", "שרטטו מסנן מסדר ראשון", "השוו למדידה"],
    resumeBullet: "כתיבת כלי ב-Python לשרטוט תגובת תדר של מסננים",
    category: "project" as const,
  });

  it("gets a stable ascii id from the hash of the title, since a Hebrew title has no Latin letters to slug", async () => {
    const a = await generateQuest(createFakeAi([hebrew("תבנו משרטט בודה ב-Python")]), [], []);
    const again = await generateQuest(createFakeAi([hebrew("תבנו משרטט בודה ב-Python")]), [], []);
    const other = await generateQuest(createFakeAi([hebrew("תבנו מנתח ספקטרום")]), [], []);
    expect(a.id).toMatch(/^ai\/python-[a-z0-9]+$/);
    expect(again.id).toBe(a.id);
    expect(other.id).toMatch(/^ai\/[a-z0-9]+$/);
    expect(other.id).not.toBe(a.id);
    expect(a.source).toBe("ai");
  });
});

describe("the Hebrew rules in the prompts", () => {
  it("tells every lesson prompt the reader studies in Hebrew, the register, the glosses and what stays Latin", () => {
    for (const section of ["spark", "wider", "founder"] as const) {
      const p = lessonSystemPrompt(section, COURSE_NAMES);
      expect(p).toContain("studies in Hebrew");
      expect(p).toMatch(/No nikud/);
      expect(p).toMatch(/teaching assistant/);
      expect(p).toMatch(/Latin letters/);
      expect(p).toMatch(/gloss/);
      expect(p).toMatch(/examples of tone only/);
      expect(p).toMatch(/Hebrew query/);
      expect(p).toContain("V_{out}");
    }
  });

  it("asks the fact-checker for Hebrew corrections and for wrong Hebrew terms", () => {
    expect(FACTCHECK_SYSTEM).toMatch(/Write newValue in Hebrew/);
    expect(FACTCHECK_SYSTEM).toMatch(/Hebrew technical terms/);
  });
});

describe("prompts", () => {
  it("builds the widget catalog from the registry with every parameter range", () => {
    const catalog = widgetCatalog();
    for (const id of WIDGET_IDS) {
      expect(catalog).toContain(id);
      expect(catalog).toContain(WIDGETS[id].description);
      for (const [name, p] of Object.entries(WIDGETS[id].params)) {
        expect(catalog).toContain(`${name}`);
        expect(catalog).toContain(`${p.min} to ${p.max}`);
      }
    }
  });

  it("gives every lesson section the reader, the caps, the catalog and the no-URL rule", () => {
    for (const section of ["spark", "wider", "founder"] as const) {
      const p = lessonSystemPrompt(section, COURSE_NAMES);
      expect(p).toContain("second-year");
      expect(p).toContain("Tel Aviv University");
      expect(p).toContain("25 words");
      expect(p).toContain("45 words");
      expect(p).toContain("6 to 9 cards");
      expect(p).toContain(widgetCatalog());
      expect(p).toMatch(/never write a URL/i);
    }
    // Caps are stated with a margin under what validation enforces (25 and 45).
    for (const section of ["spark", "wider", "founder"] as const) {
      const p = lessonSystemPrompt(section, COURSE_NAMES);
      expect(p).toContain("at most 22 words");
      expect(p).toContain("at most 40 words");
    }
    expect(FACTCHECK_SYSTEM).toContain("at most 22 words");
    expect(FACTCHECK_SYSTEM).toContain("at most 40 words");
    const plotGuide = lessonSystemPrompt("wider", COURSE_NAMES);
    expect(plotGuide).toContain("log(x), not ln(x)");
    expect(plotGuide).toContain("^ for powers, not **");
    expect(plotGuide).toContain("under 200 characters");
    expect(lessonSystemPrompt("spark", COURSE_NAMES)).toMatch(/gloss/i);
    expect(lessonSystemPrompt("founder", COURSE_NAMES)).toMatch(/hardware or deep-tech/);
  });

  it("tells the fact-checker to return an empty list and leave style alone", () => {
    expect(FACTCHECK_SYSTEM).toMatch(/empty/);
    expect(FACTCHECK_SYSTEM).toMatch(/style/);
  });
});
