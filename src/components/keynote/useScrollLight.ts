"use client";

import { useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { RefObject } from "react";

/**
 * Lit from darkness, tied to scroll: as `ref` rises from the bottom of the screen to its middle,
 * `lit` goes 0 → 1 (an object's light, a story's brightness), `pool` brings up the glow behind it and
 * `dim` lowers the silhouette under the lit layer. `floor` is how bright it starts (0 for an object,
 * more for text, which must stay legible). Under reduced motion everything is simply lit.
 * Today's chapters and Signal's stories share it.
 */
export function useScrollLight(
  ref: RefObject<HTMLElement | null>,
  { floor = 0, fullAt = 0.5 }: { floor?: number; fullAt?: number } = {},
): { lit: MotionValue<number>; pool: MotionValue<number>; dim: MotionValue<number> } {
  const reduce = useReducedMotion();
  // Fully lit once its top reaches `fullAt` of the screen height (0.5: the middle).
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", `start ${fullAt}`] });
  const lit = useTransform(scrollYProgress, [0, 0.4, 1], reduce ? [1, 1, 1] : [floor, floor + (1 - floor) * 0.1, 1]);
  const pool = useTransform(scrollYProgress, [0.3, 1], reduce ? [1, 1] : [0, 1]);
  const dim = useTransform(scrollYProgress, [0.6, 1], reduce ? [0.35, 0.35] : [1, 0.35]);
  return { lit, pool, dim };
}
