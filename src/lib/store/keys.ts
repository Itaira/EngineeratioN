export const KEYS = {
  drop: (d: string) => `drop:${d}`,
  progress: "progress",
  quests: "quests",
  ideas: "ideas",
  usage: (m: string) => `usage:${m}`,
  flags: "flags",
  push: "push",
  authFails: "auth:fails",
} as const;
