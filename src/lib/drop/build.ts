import type { Ai } from "@/lib/ai/types";
import { generateFounder } from "@/lib/content/generate/founder";
import { generateLesson } from "@/lib/content/generate/lesson";
import { generateQuest } from "@/lib/content/generate/quest";
import { sparkSpec } from "@/lib/content/generate/spark";
import { widerSpec } from "@/lib/content/generate/wider";
import type { Drop, Section } from "@/lib/content/schema";
import { getCourse } from "@/lib/curriculum";
import { pickSparkTopic, seededRng } from "@/lib/curriculum/picker";
import { buildDigest } from "@/lib/news/digest";
import { fetchFeedItems } from "@/lib/news/fetch";
import { clearRequestedTopic, getProgress, markTopicServed } from "@/lib/progress/service";
import { notifyDropReady as defaultNotifyDropReady } from "@/lib/push/service";
import { addAiQuest, hasQuestForWeek, type QuestState } from "@/lib/quests/service";
import { KEYS, type Store } from "@/lib/store";
import { israelDate, weekStart } from "@/lib/time";
import { getDrop, pastTitles } from "./read";

/** Each section's hard limit, so one hung call cannot run the 300-second function past its end. */
export const SECTION_TIMEOUT_MS = 240_000;

export type BuildDeps = {
  ai: Ai;
  store: Store;
  now: Date;
  fetchImpl?: typeof fetch;
  rng?: () => number;
  /** Tells his devices the drop is ready; defaults to the real push sender. Injected in tests. */
  notifyDropReady?: typeof defaultNotifyDropReady;
};

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Runs one part of the drop with the hard timeout. */
function timed<T>(name: string, job: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name} timed out after ${SECTION_TIMEOUT_MS / 1000} s`)), SECTION_TIMEOUT_MS);
  });
  return Promise.race([job(), timeout]).finally(() => clearTimeout(timer));
}

/** The section kept from the stored drop when it is `ok`, else a fresh build of it under the timeout. */
function section<T>(name: string, stored: Section<T> | undefined, job: () => Promise<T>): Promise<Section<T>> {
  if (stored?.status === "ok") return Promise.resolve(stored);
  return timed(name, job).then((data) => ({ status: "ok", data }));
}

function settled<T>(r: PromiseSettledResult<Section<T>>): Section<T> {
  return r.status === "fulfilled" ? r.value : { status: "failed", error: messageOf(r.reason) };
}

/**
 * Builds (or repairs) the drop for the Israel date of `now` and saves it once.
 * Sections already `ok` in the stored drop are kept; the others are built in parallel, and one
 * failing (or timing out) becomes that section's `failed` status without touching the rest.
 * The weekly quest is built by the first build of a week (Sunday to Saturday) with no AI quest stored for it.
 * Never calls onDemandGate: the drop is never blocked by on-demand use or the ceiling.
 */
export async function buildDrop(deps: BuildDeps): Promise<Drop> {
  const { ai, store, now, fetchImpl } = deps;
  const date = israelDate(now);
  const existing = await getDrop(store, date);
  // The week's quest is made by the first build of a week that has none yet, on any day.
  const week = weekStart(date);
  const questState = await store.get<QuestState>(KEYS.quests);
  const needQuest = !existing?.quest && !hasQuestForWeek(questState, week);
  // Read once: the picker needs it, and every lesson prompt describes the courses he is taking now.
  const progress = await getProgress(store);
  const currentCourses = progress.settings.currentCourseIds.flatMap((id) => getCourse(id)?.name ?? []);

  const results = await Promise.allSettled([
    section("spark", existing?.spark, async () => {
      const pick = pickSparkTopic({ progress, today: date, rng: deps.rng ?? seededRng(date) });
      return generateLesson(ai, sparkSpec(pick, await pastTitles(store, "spark", 30), currentCourses));
    }),
    section("wider", existing?.wider, async () =>
      generateLesson(ai, widerSpec(date, await pastTitles(store, "wider", 60), currentCourses)),
    ),
    section("signal", existing?.signal, async () => buildDigest(ai, await fetchFeedItems(now, fetchImpl))),
    section("founder", existing?.founder, async () =>
      generateFounder(ai, date, await pastTitles(store, "founder", 60), currentCourses),
    ),
    needQuest
      ? timed("quest", async () => {
          const existingTitles = (questState?.aiQuests ?? []).map((q) => q.title);
          return generateQuest(ai, await pastTitles(store, "spark", 7), existingTitles);
        })
      : Promise.resolve(existing?.quest ?? null),
  ]);
  const spark = settled(results[0]);
  const wider = settled(results[1]);
  const signal = settled(results[2]);
  const founder = settled(results[3]);

  let quest: Drop["quest"] = null;
  if (results[4].status === "fulfilled") quest = results[4].value;
  else console.warn(`weekly quest for ${date} failed: ${messageOf(results[4].reason)}`);

  const drop: Drop = { date, generatedAt: now.toISOString(), spark, wider, signal, founder, quest };
  await store.set(KEYS.drop(date), drop);

  // Bookkeeping runs after the save and only for what the saved drop holds, so a topic is marked
  // served only once its lesson exists. Each step is idempotent, so a re-run also repairs a step
  // that failed after the save.
  const topicId = spark.status === "ok" ? spark.data.topicId : null;
  if (topicId) {
    const progress = await getProgress(store);
    if (progress.topics[topicId]?.dropDate !== date) await markTopicServed(store, topicId, date);
    if (progress.requestedTopicId === topicId) await clearRequestedTopic(store, topicId);
  }
  if (quest?.source === "ai") await addAiQuest(store, quest, week);

  // The morning notification goes out once, from the run that built Spark (not from a re-run that
  // only kept it). Nothing here may fail the build: the drop is already saved.
  if (spark.status === "ok" && existing?.spark?.status !== "ok") {
    try {
      await (deps.notifyDropReady ?? defaultNotifyDropReady)(store, drop);
    } catch (e) {
      console.warn(`drop notification for ${date} failed: ${messageOf(e)}`);
    }
  }

  return drop;
}
