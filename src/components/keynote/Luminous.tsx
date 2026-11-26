"use client";

import { motion, type MotionValue } from "motion/react";
import { useId, type CSSProperties } from "react";
import type { Drawing } from "./geometry";

type LuminousProps = {
  drawing: Drawing;
  /** Sizes the object (it fills its box, keeping its aspect ratio). */
  className?: string;
  /** Classes on the lit layer, e.g. `power-on` for the CSS reveal. */
  litClassName?: string;
  litStyle?: CSSProperties;
  /** Scroll-linked lighting: the lit layer's opacity, 0 dark to 1 fully lit. */
  lit?: MotionValue<number>;
  /** The dim silhouette's opacity while unlit; it fades as the object lights, when `lit` is given. */
  dim?: MotionValue<number>;
};

/**
 * A line drawing that emits light. Two stacked layers: a dim silhouette (always there) and the lit
 * object (a wide blurred halo, a glowing stroke and a near-white core), which fades up over it. Only
 * the lit layer's opacity ever animates; the strokes and blurs are static.
 */
export function Luminous({ drawing, className = "", litClassName = "", litStyle, lit, dim }: LuminousProps) {
  const id = useId().replace(/:/g, "");
  const halo = `${id}-halo`;
  const soft = `${id}-soft`;
  const { strokes, viewBox, dots = [] } = drawing;

  const litLayer = (
    <svg viewBox={viewBox} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <filter id={halo} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={soft} x="-10%" y="-20%" width="120%" height="140%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g filter={`url(#${halo})`} stroke="var(--accent)">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} strokeWidth={s.strength >= 1 ? 7 : 4} strokeOpacity={0.55 * s.strength} />
          ))}
        </g>
        <g filter={`url(#${soft})`} stroke="var(--accent)">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} strokeWidth={s.strength >= 1 ? 2.6 : 1.4} strokeOpacity={Math.min(1, 1.1 * s.strength)} />
          ))}
        </g>
        <g stroke="color-mix(in oklab, var(--accent) 35%, white)">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} strokeWidth={s.strength >= 1 ? 1.25 : 0.7} strokeOpacity={s.strength >= 1 ? 1 : 0.55 * s.strength} />
          ))}
        </g>
      </g>
      {dots.map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r={d.r * 2.6} fill="var(--accent)" opacity="0.35" filter={`url(#${halo})`} />
          <circle cx={d.x} cy={d.y} r={d.r} fill="color-mix(in oklab, var(--accent) 30%, white)" />
        </g>
      ))}
    </svg>
  );

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <motion.svg viewBox={viewBox} className="absolute inset-0 h-full w-full overflow-visible" style={dim ? { opacity: dim } : undefined}>
        <g fill="none" stroke="var(--color-dim)" strokeLinecap="round" strokeLinejoin="round">
          {strokes.map((s, i) => (
            <path key={i} d={s.d} strokeWidth={s.strength >= 1 ? 1.5 : 0.9} strokeOpacity={s.strength >= 1 ? 1 : 0.7} />
          ))}
        </g>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="var(--color-dim)" />
        ))}
      </motion.svg>
      {lit ? (
        <motion.div className={`absolute inset-0 ${litClassName}`} style={{ ...litStyle, opacity: lit }}>
          {litLayer}
        </motion.div>
      ) : (
        <div className={`absolute inset-0 ${litClassName}`} style={litStyle}>
          {litLayer}
        </div>
      )}
    </div>
  );
}
