import { KEYS, type Store } from "@/lib/store";
import { getCourse, getTopic } from "@/lib/curriculum";
import type { SectionId } from "@/lib/content/schema";
import { nextStreak } from "./streak";
import { DEFAULT_COURSE_IDS, DEFAULT_SEMESTER_START, type Progress, type Settings } from "./types";

function defaults(): Progress {
  return {
    completed: {},
    topics: {},
    streak: { current: 0, best: 0, lastActive: null, freezeWeek: null },
    requestedTopicId: null,
    settings: {
      currentCourseIds: [...DEFAULT_COURSE_IDS],
      markers: {},
      semesterStart: DEFAULT_SEMESTER_START,
    },
  };
}

/** Fills any field an older stored object lacks. */
function normalize(raw: Partial<Progress> | null): Progress {
  const d = defaults();
  if (!raw) return d;
  return {
    completed: raw.completed ?? d.completed,
    topics: raw.topics ?? d.topics,
    streak: { ...d.streak, ...raw.streak },
    requestedTopicId: raw.requestedTopicId ?? null,
    settings: { ...d.settings, ...raw.settings },
  };
}

export async function getProgress(store: Store): Promise<Progress> {
  return normalize(await store.get<Partial<Progress>>(KEYS.progress));
}

function mutate(store: Store, fn: (p: Progress) => Progress): Promise<Progress> {
  return store.update<Progress>(KEYS.progress, (current) => fn(normalize(current)));
}

export function completeLesson(
  store: Store,
  a: { date: string; section: SectionId; today: string },
): Promise<Progress> {
  return mutate(store, (p) => {
    const key = `${a.date}:${a.section}`;
    if (p.completed[key]) return p;
    const next: Progress = {
      ...p,
      completed: { ...p.completed, [key]: { at: a.today } },
      streak: nextStreak(p.streak, a.today),
    };
    if (a.section === "spark") {
      const topics = { ...p.topics };
      for (const [id, t] of Object.entries(topics)) {
        if (t.dropDate === a.date) topics[id] = { ...t, done: true };
      }
      next.topics = topics;
    }
    return next;
  });
}

export async function markTopicServed(store: Store, topicId: string, dropDate: string): Promise<void> {
  await mutate(store, (p) => ({
    ...p,
    topics: { ...p.topics, [topicId]: { dropDate, done: p.topics[topicId]?.done ?? false } },
  }));
}

export async function requestTopic(store: Store, topicId: string): Promise<void> {
  if (!getTopic(topicId)) throw new Error(`Unknown topic: ${topicId}`);
  await mutate(store, (p) => ({ ...p, requestedTopicId: topicId }));
}

/** Clears the Map request once it has been served. A newer request for another topic is kept. */
export async function clearRequestedTopic(store: Store, topicId: string): Promise<void> {
  await mutate(store, (p) => (p.requestedTopicId === topicId ? { ...p, requestedTopicId: null } : p));
}

export function updateSettings(store: Store, patch: Partial<Settings>): Promise<Progress> {
  return mutate(store, (p) => {
    const s: Settings = { ...p.settings };
    if (patch.currentCourseIds) {
      s.currentCourseIds = patch.currentCourseIds.filter((id) => getCourse(id));
    }
    if (patch.markers) {
      const markers = { ...s.markers };
      for (const [id, m] of Object.entries(patch.markers)) {
        const course = getCourse(id);
        if (!course || !Number.isFinite(m)) continue;
        markers[id] = Math.min(Math.max(Math.round(m), 1), course.maxUnit);
      }
      s.markers = markers;
    }
    if (patch.semesterStart) s.semesterStart = patch.semesterStart;
    return { ...p, settings: s };
  });
}
