import type { CSSProperties } from "react";

/** Each Today section's name and its light (accent token). Plain data, so server and client code can share it. */
export const SECTIONS = {
  spark: { name: "Spark", accent: "var(--color-spark)" },
  wider: { name: "Wider World", accent: "var(--color-wider)" },
  signal: { name: "Signal", accent: "var(--color-signal)" },
  founder: { name: "Founder", accent: "var(--color-founder)" },
  levelup: { name: "Level Up", accent: "var(--color-levelup)" },
} as const;

export type SectionKey = keyof typeof SECTIONS;

/** Sets `--accent`: the section light that glow pools, rails, LEDs and pills read. */
export function accentStyle(accent: string): CSSProperties {
  return { "--accent": accent } as CSSProperties;
}
