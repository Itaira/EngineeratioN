import type { CSSProperties } from "react";

/** Each Today section's name, emoji and accent token. Plain data, so server and client code can share it. */
export const SECTIONS = {
  spark: { name: "Spark", emoji: "⚡", accent: "var(--color-spark)" },
  wider: { name: "Wider World", emoji: "🌍", accent: "var(--color-wider)" },
  signal: { name: "Signal", emoji: "📡", accent: "var(--color-signal)" },
  founder: { name: "Founder", emoji: "🚀", accent: "var(--color-founder)" },
  levelup: { name: "Level Up", emoji: "🛠️", accent: "var(--color-levelup)" },
} as const;

export type SectionKey = keyof typeof SECTIONS;

/** Sets `--accent`, which `.tile`, `.accent-*` and `.chip` in globals.css read. */
export function accentStyle(accent: string): CSSProperties {
  return { "--accent": accent } as CSSProperties;
}
