export type Streak = {
  current: number;
  best: number;
  lastActive: string | null;
  freezeWeek: string | null;
};

/** "I'm about here", set by him: the unit and the Israel date he set it, so it keeps advancing from there. */
export type Marker = { unit: number; setOn: string };

export type Settings = {
  currentCourseIds: string[];
  /** Only courses whose marker he set; the others follow the semester estimate. */
  markers: Record<string, Marker>;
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
