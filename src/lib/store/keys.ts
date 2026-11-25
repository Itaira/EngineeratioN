export const KEYS = {
  drop: (d: string) => `drop:${d}`,
  progress: "progress",
  quests: "quests",
  ideas: "ideas",
  usage: (m: string) => `usage:${m}`,
  flags: "flags",
  push: "push",
  authFails: "auth:fails",
  /** Start time (ms) of an in-flight drop build for the date; see src/lib/drop/build-lock.ts. */
  building: (d: string) => `building:${d}`,
} as const;
