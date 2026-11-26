import { KEYS, type Store } from "@/lib/store";
import { getCourse, getTopic } from "@/lib/curriculum";
import type { SectionId } from "@/lib/content/schema";
import { isDateString, israelDate } from "@/lib/time";
import { nextStreak } from "./streak";
import { DEFAULT_COURSE_IDS, DEFAULT_SEMESTER_START, type Marker, type Progress, type Settings } from "./types";

/** What `updateSettings` takes: a marker is a unit to set (dated today) or null to go back to the estimate. */
export type SettingsPatch = {
  currentCourseIds?: string[];
  markers?: Record<string, number | null>;
  semesterStart?: string;
};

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

/**
 * Markers as stored: `{ unit, setOn }`. An older bare number is read as set `today` (so it starts
 * advancing from now); anything else is dropped.
 */
function normalizeMarkers(raw: unknown, today: string): Record<string, Marker> {
  if (typeof raw !== "object" || raw === null) return {};
  const out: Record<string, Marker> = {};
  for (const [id, m] of Object.entries(raw)) {
    if (typeof m === "number" && Number.isFinite(m)) out[id] = { unit: m, setOn: today };
    else if (typeof m === "object" && m !== null && Number.isFinite(m.unit) && isDateString(m.setOn)) out[id] = { unit: m.unit, setOn: m.setOn };
  }
  return out;
}

/** Fills any field an older stored object lacks, and brings old markers to the current form. */
function normalize(raw: Partial<Progress> | null, today: string): Progress {
  const d = defaults();
  if (!raw) return d;
  const settings = { ...d.settings, ...raw.settings };
  return {
    completed: raw.completed ?? d.completed,
    topics: raw.topics ?? d.topics,
    streak: { ...d.streak, ...raw.streak },
    requestedTopicId: raw.requestedTopicId ?? null,
    settings: { ...settings, markers: normalizeMarkers(settings.markers, today) },
  };
}

export async function getProgress(store: Store): Promise<Progress> {
  return normalize(await store.get<Partial<Progress>>(KEYS.progress), israelDate());
}

/** Every write: a pure function of the stored value (the cloud store may run it more than once). */
function mutate(store: Store, fn: (p: Progress) => Progress): Promise<Progress> {
  const today = israelDate();
  return store.update<Progress>(KEYS.progress, (current) => fn(normalize(current, today)));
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

/** A number sets that course's marker (rounded, clamped, dated `today`); null removes it so the estimate applies again. */
export function updateSettings(store: Store, patch: SettingsPatch, today: string = israelDate()): Promise<Progress> {
  return mutate(store, (p) => {
    const s: Settings = { ...p.settings };
    if (patch.currentCourseIds) {
      s.currentCourseIds = patch.currentCourseIds.filter((id) => getCourse(id));
    }
    if (patch.markers) {
      const markers = { ...s.markers };
      for (const [id, m] of Object.entries(patch.markers)) {
        const course = getCourse(id);
        if (!course) continue;
        if (m === null) {
          delete markers[id];
          continue;
        }
        if (!Number.isFinite(m)) continue;
        markers[id] = { unit: Math.min(Math.max(Math.round(m), 1), course.maxUnit), setOn: today };
      }
      s.markers = markers;
    }
    if (patch.semesterStart) s.semesterStart = patch.semesterStart;
    return { ...p, settings: s };
  });
}
