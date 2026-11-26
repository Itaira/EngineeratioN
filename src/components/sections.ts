import type { CSSProperties } from "react";
import { he } from "@/i18n/he";

/** Each Today section's Hebrew name and its light (accent token). Plain data, so server and client code can share it. */
export const SECTIONS = {
  spark: { name: he.sections.spark, accent: "var(--color-spark)" },
  wider: { name: he.sections.wider, accent: "var(--color-wider)" },
  signal: { name: he.sections.signal, accent: "var(--color-signal)" },
  founder: { name: he.sections.founder, accent: "var(--color-founder)" },
  levelup: { name: he.sections.levelup, accent: "var(--color-levelup)" },
} as const;

export type SectionKey = keyof typeof SECTIONS;

/** Sets `--accent`: the section light that glow pools, rails, LEDs and pills read. */
export function accentStyle(accent: string): CSSProperties {
  return { "--accent": accent } as CSSProperties;
}
