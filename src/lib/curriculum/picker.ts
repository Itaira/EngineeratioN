import { daysBetween } from "@/lib/time";
import type { Progress, Settings } from "@/lib/progress/types";
import { COURSES, getTopic, type Course, type Topic } from "./index";

export type Bucket = "requested" | "current" | "review" | "preview" | "extra";
type Candidate = { topic: Topic; course: Course };

const WEIGHTS = { current: 0.5, review: 0.2, preview: 0.15, extra: 0.15 } as const;
type WeightedBucket = keyof typeof WEIGHTS;
const ORDER: WeightedBucket[] = ["current", "review", "preview", "extra"];

/**
 * Unit the lectures have reached. A marker he set keeps advancing at the course's pace (maxUnit / 13
 * units a week) from the day he set it, rounded up and kept within 1..maxUnit; without one it is the
 * semester week scaled to the course.
 */
export function markerFor(course: Course, settings: Settings, today: string): number {
  const set = settings.markers[course.id];
  if (set !== undefined) {
    const weeks = Math.max(0, Math.floor(daysBetween(set.setOn, today) / 7));
    // Multiply before dividing so a whole number of units stays exact before the round up.
    const unit = Math.ceil(set.unit + (weeks * course.maxUnit) / 13);
    return Math.min(Math.max(unit, 1), course.maxUnit);
  }
  const week = Math.min(Math.max(Math.floor(daysBetween(settings.semesterStart, today) / 7) + 1, 1), 13);
  return Math.ceil((week / 13) * course.maxUnit);
}

/** Small deterministic generator (mulberry32 seeded by an FNV-1a hash). Returns [0, 1). */
export function seededRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function unserved(course: Course, progress: Progress): Topic[] {
  return course.topics.filter((t) => !progress.topics[t.id]);
}

function currentCandidates(progress: Progress, today: string): Candidate[] {
  const out: Candidate[] = [];
  for (const id of progress.settings.currentCourseIds) {
    const course = COURSES.find((c) => c.id === id);
    if (!course) continue;
    const marker = markerFor(course, progress.settings, today);
    const reached = unserved(course, progress).filter((t) => t.unit <= marker);
    const recent = reached.filter((t) => t.unit >= marker - 2);
    for (const topic of recent.length > 0 ? recent : reached) out.push({ topic, course });
  }
  return out;
}

function bucketCandidates(progress: Progress, today: string): Record<WeightedBucket, Candidate[]> {
  const currentIds = new Set(progress.settings.currentCourseIds);
  const currentTerms = COURSES.filter((c) => currentIds.has(c.id) && c.term !== null).map((c) => c.term as number);
  const highest = currentTerms.length > 0 ? Math.max(...currentTerms) : 0;
  const rest = COURSES.filter((c) => !currentIds.has(c.id));
  const collect = (courses: Course[]): Candidate[] =>
    courses.flatMap((course) => unserved(course, progress).map((topic) => ({ topic, course })));
  return {
    current: currentCandidates(progress, today),
    review: collect(rest.filter((c) => c.kind === "mandatory" && c.term !== null && c.term < highest)),
    preview: collect(
      rest.filter((c) => c.kind === "track" || (c.kind === "mandatory" && c.term !== null && c.term > highest)),
    ),
    extra: collect(rest.filter((c) => c.kind === "extra")),
  };
}

function bucketOf(course: Course, progress: Progress): Bucket {
  if (progress.settings.currentCourseIds.includes(course.id)) return "current";
  if (course.kind === "extra") return "extra";
  if (course.kind === "track") return "preview";
  const currentTerms = COURSES.filter((c) => progress.settings.currentCourseIds.includes(c.id) && c.term !== null).map(
    (c) => c.term as number,
  );
  const highest = currentTerms.length > 0 ? Math.max(...currentTerms) : 0;
  return (course.term ?? 0) < highest ? "review" : "preview";
}

/** Pure: the same arguments always give the same pick. */
export function pickSparkTopic(a: { progress: Progress; today: string; rng: () => number }): Candidate & {
  bucket: Bucket;
} {
  const { progress, today, rng } = a;

  const requested = progress.requestedTopicId ? getTopic(progress.requestedTopicId) : null;
  if (requested && !progress.topics[requested.topic.id]) return { ...requested, bucket: "requested" };

  const candidates = bucketCandidates(progress, today);
  const open = ORDER.filter((b) => candidates[b].length > 0);

  if (open.length > 0) {
    const total = open.reduce((sum, b) => sum + WEIGHTS[b], 0);
    let roll = rng() * total;
    let chosen = open[open.length - 1];
    for (const b of open) {
      if (roll < WEIGHTS[b]) {
        chosen = b;
        break;
      }
      roll -= WEIGHTS[b];
    }
    const list = candidates[chosen];
    return { ...list[Math.floor(rng() * list.length)], bucket: chosen };
  }

  // Everything served: the least recently served topic (smallest dropDate; ties by id).
  const oldest = Object.entries(progress.topics)
    .filter(([id]) => getTopic(id))
    .sort(([ia, ta], [ib, tb]) => ta.dropDate.localeCompare(tb.dropDate) || ia.localeCompare(ib))[0];
  if (!oldest) throw new Error("No topics available to pick from");
  const found = getTopic(oldest[0])!;
  return { ...found, bucket: bucketOf(found.course, progress) };
}
