// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createClaudeAi } from "@/lib/ai/claude";
import { createFakeAi } from "@/lib/ai/fake";
import { FACTCHECK_SYSTEM } from "@/lib/content/generate/prompts";
import { DropSchema, type Lesson, type LessonDraft } from "@/lib/content/schema";
import { getTopic } from "@/lib/curriculum";
import { getProgress, requestTopic, updateSettings } from "@/lib/progress/service";
import type { Ai } from "@/lib/ai/types";
import type { QuestState } from "@/lib/quests/service";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { buildDrop, SECTION_TIMEOUT_MS } from "./build";
import { getDrop } from "./read";

// ---------------------------------------------------------------------------------------------
// Fixtures

if (sampleDrop.spark.status !== "ok" || sampleDrop.wider.status !== "ok") throw new Error("fixture must be ok");
const asDraft = (l: Lesson): LessonDraft => ({
  title: l.title,
  teaser: l.teaser,
  minutes: l.minutes,
  cards: l.cards.map((c) =>
    c.type === "visual" && c.visual.kind === "plot" ? { ...c, visual: { ...c.visual, points: null } } : c,
  ),
});
/** Valid model drafts: the Spark one carries a Hebrew gloss, so it passes for any picked topic. */
const sparkDraft = asDraft(sampleDrop.spark.data);
const widerDraft = asDraft(sampleDrop.wider.data);

type Part = "spark" | "wider" | "signal" | "founder" | "quest";
const HANG = "hang" as const;

/** Which part of the drop a model request belongs to, read from the user prompt. */
function partOf(user: string): Part | "factcheck" {
  if (user.startsWith("Headlines")) return "signal";
  if (user.includes("Write this week's quest.")) return "quest";
  if (user.includes("Choose today's company.") || user.includes("Write today's problem.")) return "founder";
  if (user.startsWith("Company:")) return "founder";
  if (user.startsWith("Course:")) return "spark";
  if (user.startsWith("Domain:")) return "wider";
  if (user.startsWith("Lesson title:")) return "factcheck";
  throw new Error(`unrecognised request: ${user.slice(0, 60)}`);
}

function answer(user: string): unknown {
  if (user.startsWith("Headlines")) {
    return {
      stories: ["n1", "n2", "n3", "n4", "n5"].map((itemId) => ({ itemId, headline: "כותרת", what: "מה קרה.", why: "למה זה חשוב.", tag: "Chips" })),
    };
  }
  if (user.includes("Write this week's quest.")) {
    return {
      title: "Build a Bode plotter in Python",
      why: "It makes frequency response concrete.",
      steps: ["Install Python", "Plot a first-order filter", "Compare with LTspice"],
      resumeBullet: "Built a Python Bode plotter and checked it against LTspice simulations.",
      category: "project",
    };
  }
  if (user.includes("Choose today's company.")) return { company: "Mobileye" };
  if (user.includes("Write today's problem.")) {
    return { title: "The thirsty greenhouse", scenario: "A farmer waters on a timer.", question: "What would you build?" };
  }
  if (user.startsWith("Course:")) return sparkDraft;
  if (user.startsWith("Domain:") || user.startsWith("Company:")) return widerDraft;
  throw new Error(`no answer for: ${user.slice(0, 60)}`);
}

/** A fake model for the whole drop. `fail` makes a part throw or hang; `only` makes any other part throw. */
function fakeAi(opts: { fail?: Partial<Record<Part, Error | typeof HANG>>; only?: Part[] } = {}) {
  return createFakeAi(({ kind, user }) => {
    if (kind === "factcheck") return { corrections: [] };
    const part = partOf(user) as Part;
    if (opts.only && !opts.only.includes(part)) return new Error(`unexpected ${part} request`);
    const failure = opts.fail?.[part];
    if (failure === HANG) return new Promise(() => {});
    if (failure) return failure;
    return answer(user);
  });
}

/** Feeds: every RSS source serves 6 fresh items; Hacker News gets RSS too, so it fails and is skipped. */
const workingFetch = (async (url: string | URL | Request) => {
  const base = String(url);
  const items = Array.from(
    { length: 6 },
    (_, i) =>
      `<item><title>Story ${i} from ${base}</title><link>https://news.example/${encodeURIComponent(base)}/${i}</link>` +
      `<pubDate>Thu, 26 Nov 2026 0${i}:00:00 GMT</pubDate><description>Summary ${i}</description></item>`,
  ).join("");
  return new Response(`<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`);
}) as typeof fetch;
const failingFetch = (async () => {
  throw new Error("network down");
}) as typeof fetch;

/** 05:00 in Israel on the given date. */
const at = (date: string) => new Date(`${date}T03:00:00Z`);
const THURSDAY = "2026-11-26";
const SUNDAY = "2026-11-22";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------------------------

describe("buildDrop", () => {
  it("builds every section, saves the drop once and marks the Spark topic served", async () => {
    const store = new MemoryStore();
    const setSpy = vi.spyOn(store, "set");
    const drop = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: workingFetch });

    expect(DropSchema.parse(drop)).toEqual(drop);
    expect(drop.date).toBe(THURSDAY);
    expect([drop.spark.status, drop.wider.status, drop.signal.status, drop.founder.status]).toEqual(["ok", "ok", "ok", "ok"]);
    expect(await getDrop(store, THURSDAY)).toEqual(drop);
    expect(setSpy.mock.calls.filter(([key]) => key === KEYS.drop(THURSDAY))).toHaveLength(1);

    if (drop.spark.status !== "ok") throw new Error("spark");
    const topicId = drop.spark.data.topicId!;
    expect(getTopic(topicId)).not.toBeNull();
    expect((await getProgress(store)).topics[topicId]).toEqual({ dropDate: THURSDAY, done: false });
    if (drop.signal.status !== "ok") throw new Error("signal");
    expect(drop.signal.data.stories).toHaveLength(5);
  });

  it("marks Signal failed when every feed rejects, and still builds the other sections", async () => {
    const store = new MemoryStore();
    const drop = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: failingFetch });
    expect(drop.signal).toEqual({ status: "failed", error: "אין מספיק חדשות" });
    expect([drop.spark.status, drop.wider.status, drop.founder.status]).toEqual(["ok", "ok", "ok"]);

    // Idempotent: a second run only rebuilds what failed.
    const ai2 = fakeAi({ only: ["signal"] });
    const again = await buildDrop({ ai: ai2, store, now: at(THURSDAY), fetchImpl: workingFetch });
    expect(again.signal.status).toBe("ok");
    expect(again.spark).toEqual(drop.spark);
    expect(again.wider).toEqual(drop.wider);
    expect(again.founder).toEqual(drop.founder);
    expect(ai2.calls).toHaveLength(1);
    expect(Object.keys((await getProgress(store)).topics)).toHaveLength(1);
    expect(await getDrop(store, THURSDAY)).toEqual(again);
  });

  it("turns one section's error into a failed status without touching the others", async () => {
    const store = new MemoryStore();
    const drop = await buildDrop({
      ai: fakeAi({ fail: { wider: new Error("model unavailable"), founder: new Error("founder broke") } }),
      store,
      now: at(THURSDAY),
      fetchImpl: workingFetch,
    });
    expect(drop.wider).toEqual({ status: "failed", error: "model unavailable" });
    expect(drop.founder).toEqual({ status: "failed", error: "founder broke" });
    expect([drop.spark.status, drop.signal.status]).toEqual(["ok", "ok"]);
    expect(await getDrop(store, THURSDAY)).toEqual(drop);
  });

  it("does not mark a topic served when Spark fails, keeps the request, and serves it on the re-run", async () => {
    const store = new MemoryStore();
    const { COURSES } = await import("@/lib/curriculum");
    const topicId = COURSES.find((c) => c.kind === "track")!.topics[0].id;
    await requestTopic(store, topicId);

    const failed = await buildDrop({
      ai: fakeAi({ fail: { spark: new Error("spark broke") } }),
      store,
      now: at(THURSDAY),
      fetchImpl: workingFetch,
    });
    expect(failed.spark).toEqual({ status: "failed", error: "spark broke" });
    let progress = await getProgress(store);
    expect(progress.topics).toEqual({});
    expect(progress.requestedTopicId).toBe(topicId);

    const ai2 = fakeAi({ only: ["spark"] });
    const fixed = await buildDrop({ ai: ai2, store, now: at(THURSDAY), fetchImpl: workingFetch });
    if (fixed.spark.status !== "ok") throw new Error("spark should be ok");
    expect(fixed.spark.data.topicId).toBe(topicId);
    expect(ai2.calls[0].user).toContain(getTopic(topicId)!.topic.title);
    progress = await getProgress(store);
    expect(progress.topics[topicId]).toEqual({ dropDate: THURSDAY, done: false });
    expect(progress.requestedTopicId).toBeNull();
    expect(fixed.wider).toEqual(failed.wider);
  });

  it("on a re-run with every section ok, calls no model and repairs a missing served mark", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.drop(THURSDAY), sampleDrop);
    const ai = fakeAi({ only: [] });
    const drop = await buildDrop({ ai, store, now: at(THURSDAY), fetchImpl: failingFetch });
    expect(ai.calls).toEqual([]);
    expect(drop.spark).toEqual(JSON.parse(JSON.stringify(sampleDrop.spark)));
    expect(drop.quest).toEqual(sampleDrop.quest);
    expect((await getProgress(store)).topics).toEqual({ "signals-fourier-series": { dropDate: THURSDAY, done: false } });
  });

  describe("force: rewrite today's drop", () => {
    /** A fake that records which part each request belongs to, and gives Wider and Spark their own titles. */
    function recordingAi(titles: { spark?: string; wider?: string } = {}) {
      const parts: string[] = [];
      const ai = createFakeAi(({ kind, user }) => {
        if (kind === "factcheck") return { corrections: [] };
        const part = partOf(user);
        parts.push(part);
        if (part === "spark" && titles.spark) return { ...sparkDraft, title: titles.spark };
        if (part === "wider" && titles.wider) return { ...widerDraft, title: titles.wider };
        return answer(user);
      });
      return { ai, calls: ai.calls, parts };
    }

    it("rebuilds all four sections even when every one is already ok, and replaces their content", async () => {
      const store = new MemoryStore();
      const first = await buildDrop({ ai: recordingAi({ wider: "כותרת ישנה" }).ai, store, now: at(THURSDAY), fetchImpl: workingFetch });
      if (first.wider.status !== "ok") throw new Error("wider");

      const rec = recordingAi({ wider: "כותרת חדשה" });
      const second = await buildDrop({ ai: rec.ai, store, now: at(THURSDAY), fetchImpl: workingFetch, force: true });
      expect([...new Set(rec.parts)].sort()).toEqual(["founder", "signal", "spark", "wider"]);
      expect([second.spark.status, second.wider.status, second.signal.status, second.founder.status]).toEqual(["ok", "ok", "ok", "ok"]);
      expect(second.wider.status === "ok" && second.wider.data.title).toBe("כותרת חדשה");
      expect(await getDrop(store, THURSDAY)).toEqual(second);
    });

    it("keeps the day's Spark topic and serves it once, not twice", async () => {
      const store = new MemoryStore();
      const first = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: workingFetch });
      if (first.spark.status !== "ok") throw new Error("spark");
      const topicId = first.spark.data.topicId!;
      const setSpy = vi.spyOn(store, "set");

      const rec = recordingAi();
      const second = await buildDrop({ ai: rec.ai, store, now: at(THURSDAY), fetchImpl: workingFetch, force: true });
      if (second.spark.status !== "ok") throw new Error("spark");
      expect(second.spark.data.topicId).toBe(topicId);
      expect(rec.calls.find((c) => c.user.startsWith("Course:"))?.user).toContain(getTopic(topicId)!.topic.title);
      // One topic for the day, marked once: nothing else was served and the mark was not rewritten.
      expect((await getProgress(store)).topics).toEqual({ [topicId]: { dropDate: THURSDAY, done: false } });
      expect(setSpy.mock.calls.filter(([key]) => String(key).startsWith("progress"))).toHaveLength(0);
    });

    it("does not tell the writer to avoid the lessons it is replacing, and does not notify again", async () => {
      const store = new MemoryStore();
      const notifyDropReady = vi.fn(async () => 1);
      const sparkTitle = "כותרת ספארק ייחודית";
      await buildDrop({ ai: recordingAi({ spark: sparkTitle }).ai, store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
      expect(notifyDropReady).toHaveBeenCalledTimes(1);

      const rec = recordingAi();
      await buildDrop({ ai: rec.ai, store, now: at(THURSDAY), fetchImpl: workingFetch, force: true, notifyDropReady });
      const sparkBrief = rec.calls.find((c) => c.user.startsWith("Course:"))!.user;
      expect(sparkBrief).not.toContain(sparkTitle);
      expect(sparkBrief).toContain("none yet");
      expect(notifyDropReady).toHaveBeenCalledTimes(1);
    });

    it("without force, sections already ok are kept and only the failed one is rebuilt", async () => {
      const store = new MemoryStore();
      const failed = await buildDrop({ ai: fakeAi({ fail: { wider: new Error("wider broke") } }), store, now: at(THURSDAY), fetchImpl: workingFetch });
      expect(failed.wider.status).toBe("failed");
      const rec = recordingAi();
      const fixed = await buildDrop({ ai: rec.ai, store, now: at(THURSDAY), fetchImpl: workingFetch });
      expect([...new Set(rec.parts)]).toEqual(["wider"]);
      expect(fixed.spark).toEqual(failed.spark);
      expect(fixed.founder).toEqual(failed.founder);
      expect(fixed.wider.status).toBe("ok");
    });

    it("a rewrite whose Spark fails does not let the repair serve a second topic", async () => {
      const store = new MemoryStore();
      const first = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: workingFetch });
      if (first.spark.status !== "ok") throw new Error("spark");
      const topicId = first.spark.data.topicId!;

      const failedRewrite = await buildDrop({
        ai: fakeAi({ fail: { spark: new Error("spark broke") } }),
        store,
        now: at(THURSDAY),
        fetchImpl: workingFetch,
        force: true,
      });
      expect(failedRewrite.spark).toEqual({ status: "failed", error: "spark broke" });

      const repaired = await buildDrop({ ai: fakeAi({ only: ["spark"] }), store, now: at(THURSDAY), fetchImpl: workingFetch });
      if (repaired.spark.status !== "ok") throw new Error("spark");
      expect(repaired.spark.data.topicId).toBe(topicId);
      expect(Object.keys((await getProgress(store)).topics)).toEqual([topicId]);
    });

    it("does not run the weekly quest again when the week already has one", async () => {
      const store = new MemoryStore();
      await buildDrop({ ai: fakeAi(), store, now: at(SUNDAY), fetchImpl: workingFetch });
      const state = await store.get<QuestState>(KEYS.quests);
      expect(state?.aiQuests).toHaveLength(1);
      const rec = recordingAi();
      const again = await buildDrop({ ai: rec.ai, store, now: at(SUNDAY), fetchImpl: workingFetch, force: true });
      expect(rec.parts).not.toContain("quest");
      expect(again.quest).toEqual((await getDrop(store, SUNDAY))!.quest);
      expect((await store.get<QuestState>(KEYS.quests))?.aiQuests).toHaveLength(1);
    });
  });

  it("builds with the monthly ceiling reached, through the real client", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.usage("2026-11"), { costUsd: 99, byKind: {}, onDemandByDay: {} });
    const create = vi.fn(async (req: { system: string; messages: { content: string }[] }) => {
      const user = req.messages[0].content;
      const body = req.system === FACTCHECK_SYSTEM ? { corrections: [] } : answer(user);
      return {
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(body) }],
        usage: { input_tokens: 100, output_tokens: 100 },
      };
    });
    const ai = createClaudeAi(store, () => at(THURSDAY), { beta: { messages: { create } } } as never);
    const drop = await buildDrop({ ai, store, now: at(THURSDAY), fetchImpl: workingFetch });
    expect([drop.spark.status, drop.wider.status, drop.signal.status, drop.founder.status]).toEqual(["ok", "ok", "ok", "ok"]);
    expect(create).toHaveBeenCalled();
  });

  it("uses the injected rng for the Spark pick and the date seed by default", async () => {
    const pickWith = async (rng?: () => number) => {
      const drop = await buildDrop({ ai: fakeAi(), store: new MemoryStore(), now: at(THURSDAY), fetchImpl: failingFetch, rng });
      if (drop.spark.status !== "ok") throw new Error("spark");
      return drop.spark.data.topicId;
    };
    expect(await pickWith()).toBe(await pickWith());
    const low = await pickWith(() => 0);
    const high = await pickWith(() => 0.999);
    expect(low).not.toBe(high);
  });

  it("describes the reader with his current courses from settings in every lesson prompt", async () => {
    const store = new MemoryStore();
    await updateSettings(store, { currentCourseIds: ["signals-systems", "electronic-devices"] });
    const inner = fakeAi();
    const systems: { user: string; system: string }[] = [];
    const ai: Ai = {
      structured: (req) => {
        systems.push({ user: req.user, system: req.system });
        return inner.structured(req);
      },
      stream: inner.stream,
    };
    // A teardown day, so all three lesson prompts are sent.
    const drop = await buildDrop({ ai, store, now: at("2026-11-27"), fetchImpl: workingFetch });
    expect(drop.founder.status === "ok" && drop.founder.data.kind).toBe("teardown");
    const lessons = systems.filter((c) => /^(Course|Domain|Company):/.test(c.user));
    expect(lessons.map((c) => c.user.split(":")[0]).sort()).toEqual(["Company", "Course", "Domain"]);
    for (const c of lessons) expect(c.system).toContain("is now taking אותות ומערכות and התקנים אלקטרוניים.");
    expect(systems.find((c) => c.user.startsWith("Course:"))!.user).toMatch(/Where this topic comes from: /);
  });

  it("passes past titles to the generators", async () => {
    const store = new MemoryStore();
    await buildDrop({ ai: fakeAi(), store, now: at("2026-11-25"), fetchImpl: failingFetch });
    const ai = fakeAi();
    await buildDrop({ ai, store, now: at(THURSDAY), fetchImpl: failingFetch });
    const sparkCall = ai.calls.find((c) => c.user.startsWith("Course:"))!;
    const widerCall = ai.calls.find((c) => c.user.startsWith("Domain:"))!;
    const founderCall = ai.calls.find((c) => c.user.includes("Write today's problem.") || c.user.includes("Choose today's company."))!;
    expect(sparkCall.user).toContain(sparkDraft.title);
    expect(widerCall.user).toContain(widerDraft.title);
    // 2026-11-25 is a teardown day; the fake writes its lesson from the Wider World draft.
    expect(founderCall.user).toContain(widerDraft.title);
  });

  it("fails a hung section after the hard timeout and keeps the rest", async () => {
    expect(SECTION_TIMEOUT_MS).toBe(240_000);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const store = new MemoryStore();
    const pending = buildDrop({ ai: fakeAi({ fail: { wider: HANG } }), store, now: at(THURSDAY), fetchImpl: workingFetch });
    await vi.advanceTimersByTimeAsync(SECTION_TIMEOUT_MS - 1);
    expect(await getDrop(store, THURSDAY)).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    const drop = await pending;
    expect(drop.wider).toEqual({ status: "failed", error: 'הבנייה של "wider" חרגה מ-240 שניות' });
    expect([drop.spark.status, drop.signal.status, drop.founder.status]).toEqual(["ok", "ok", "ok"]);
  });

  describe("weekly quest", () => {
    it("is generated on a Sunday and saved to the quests list", async () => {
      const store = new MemoryStore();
      const drop = await buildDrop({ ai: fakeAi(), store, now: at(SUNDAY), fetchImpl: failingFetch });
      expect(drop.quest).not.toBeNull();
      expect(drop.quest).toMatchObject({ id: "ai/build-a-bode-plotter-in-python", source: "ai" });
      const state = await store.get<QuestState>(KEYS.quests);
      expect(state).toEqual({ status: {}, aiQuests: [{ ...drop.quest, week: SUNDAY }] });

      // Not again on a re-run the same Sunday.
      const ai2 = fakeAi({ only: ["signal"] });
      const again = await buildDrop({ ai: ai2, store, now: at(SUNDAY), fetchImpl: failingFetch });
      expect(again.quest).toEqual(drop.quest);
      expect(ai2.calls.map((c) => partOf(c.user))).toEqual([]);
      expect((await store.get<QuestState>(KEYS.quests))!.aiQuests).toHaveLength(1);
    });

    it("is generated on any day of a week that has no AI quest yet, recorded with its week, and not again that week", async () => {
      const store = new MemoryStore();
      const drop = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: failingFetch });
      expect(drop.quest).toMatchObject({ source: "ai" });
      expect((await store.get<QuestState>(KEYS.quests))!.aiQuests).toEqual([{ ...drop.quest, week: SUNDAY }]);

      const ai = fakeAi();
      const friday = await buildDrop({ ai, store, now: at("2026-11-27"), fetchImpl: failingFetch });
      expect(friday.quest).toBeNull();
      expect(ai.calls.some((c) => partOf(c.user) === "quest")).toBe(false);

      // The next week (from Sunday 2026-11-29) gets its own, on its first build.
      const next = await buildDrop({ ai: fakeAi(), store, now: at("2026-12-01"), fetchImpl: failingFetch });
      expect(next.quest).not.toBeNull();
    });

    it("is not generated when a stored AI quest already has this week, but an old entry without a week does not count", async () => {
      const store = new MemoryStore();
      const old = { ...sampleDrop.quest!, id: "ai/old", source: "ai" as const };
      await store.set(KEYS.quests, { status: {}, aiQuests: [{ ...old, week: SUNDAY }] });
      const ai = fakeAi();
      expect((await buildDrop({ ai, store, now: at(THURSDAY), fetchImpl: failingFetch })).quest).toBeNull();
      expect(ai.calls.some((c) => partOf(c.user) === "quest")).toBe(false);

      const store2 = new MemoryStore();
      await store2.set(KEYS.quests, { status: {}, aiQuests: [old] });
      expect((await buildDrop({ ai: fakeAi(), store: store2, now: at(THURSDAY), fetchImpl: failingFetch })).quest).not.toBeNull();
    });

    it("gets recent Spark titles and existing AI quest titles, and is retried after a failure", async () => {
      const store = new MemoryStore();
      await buildDrop({ ai: fakeAi(), store, now: at("2026-11-21"), fetchImpl: failingFetch });
      await store.set(KEYS.quests, { status: {}, aiQuests: [{ ...sampleDrop.quest!, id: "ai/old", source: "ai", title: "Old quest" }] });

      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const failed = await buildDrop({ ai: fakeAi({ fail: { quest: new Error("quest broke") } }), store, now: at(SUNDAY), fetchImpl: failingFetch });
      expect(failed.quest).toBeNull();
      expect(failed.spark.status).toBe("ok");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("quest broke"));

      const ai2 = fakeAi({ only: ["quest", "signal"] });
      const fixed = await buildDrop({ ai: ai2, store, now: at(SUNDAY), fetchImpl: failingFetch });
      expect(fixed.quest).not.toBeNull();
      const questCall = ai2.calls.find((c) => partOf(c.user) === "quest")!;
      expect(questCall.user).toContain(sparkDraft.title);
      expect(questCall.user).toContain("Old quest");
      expect((await store.get<QuestState>(KEYS.quests))!.aiQuests.map((q) => q.id)).toEqual([fixed.quest!.id, "ai/old"]);
    });
  });

  describe("morning notification", () => {
    it("notifies once with the saved drop when this run built Spark", async () => {
      const store = new MemoryStore();
      const notifyDropReady = vi.fn(async () => 1);
      const drop = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
      expect(notifyDropReady).toHaveBeenCalledTimes(1);
      expect(notifyDropReady).toHaveBeenCalledWith(store, drop);
      // The drop and its bookkeeping were saved before the notification went out.
      expect(await getDrop(store, THURSDAY)).toEqual(drop);
    });

    it("does not notify when Spark failed, or when Spark was already ok before this run", async () => {
      const store = new MemoryStore();
      const notifyDropReady = vi.fn(async () => 1);
      await buildDrop({ ai: fakeAi({ fail: { spark: new Error("boom") } }), store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
      expect(notifyDropReady).not.toHaveBeenCalled();

      await store.set(KEYS.drop(THURSDAY), sampleDrop);
      await buildDrop({ ai: fakeAi({ only: [] }), store, now: at(THURSDAY), fetchImpl: failingFetch, notifyDropReady });
      expect(notifyDropReady).not.toHaveBeenCalled();
    });

    it("notifies when a repair run is the one that built Spark", async () => {
      const store = new MemoryStore();
      const notifyDropReady = vi.fn(async () => 1);
      await buildDrop({ ai: fakeAi({ fail: { spark: new Error("boom") } }), store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
      await buildDrop({ ai: fakeAi({ only: ["spark"] }), store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
      expect(notifyDropReady).toHaveBeenCalledTimes(1);
    });

    it("still resolves, with one warning, when notifying throws or rejects", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      for (const notifyDropReady of [
        vi.fn(async () => {
          throw new Error("push down");
        }),
        vi.fn(() => {
          throw new Error("sync throw");
        }),
      ]) {
        warn.mockClear();
        const store = new MemoryStore();
        const drop = await buildDrop({ ai: fakeAi(), store, now: at(THURSDAY), fetchImpl: workingFetch, notifyDropReady });
        expect(drop.spark.status).toBe("ok");
        expect(warn).toHaveBeenCalledTimes(1);
        expect(await getDrop(store, THURSDAY)).toEqual(drop);
      }
    });
  });
});
