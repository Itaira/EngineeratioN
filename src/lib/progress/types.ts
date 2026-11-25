export type Streak = {
  current: number;
  best: number;
  lastActive: string | null;
  freezeWeek: string | null;
};

export type Settings = {
  currentCourseIds: string[];
  markers: Record<string, number>;
  semesterStart: string;
};

export type Progress = {
  /** Key is `${date}:${section}`. */
  completed: Record<string, { at: string }>;
  /** Every topic ever served. */
  topics: Record<string, { dropDate: string; done: boolean }>;
  streak: Streak;
  requestedTopicId: string | null;
  settings: Settings;
};

/** Assumption: the semester starts on this Sunday. Editable in settings. */
export const DEFAULT_SEMESTER_START = "2026-10-25";

export const DEFAULT_COURSE_IDS = [
  "harmonic-analysis",
  "complex-functions",
  "probability-statistics",
  "quantum-solid-state",
  "circuits-linear-systems",
];
