import { useId } from "react";

/**
 * One trace of light inside an SVG: the same three layers as `Luminous` (a wide blurred halo, a
 * softened stroke in the section light, a near-white core), so a lesson plot, a widget's trace and
 * Today's hero object are drawn by one hand. `d` is a path in the parent SVG's coordinates.
 *
 * The blurs use the SVG's own space for their region, so a flat line (a bounding box with no height)
 * still glows.
 */
export function Filament({ d, scale = 1 }: { d: string; /** Stroke widths multiplier, for a smaller or larger drawing. */ scale?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <filter id={`${id}-halo`} filterUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={4 * scale} />
        </filter>
        <filter id={`${id}-soft`} filterUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={0.8 * scale} />
        </filter>
      </defs>
      <path d={d} stroke="var(--accent)" strokeWidth={6.5 * scale} strokeOpacity="0.5" filter={`url(#${id}-halo)`} />
      <path d={d} stroke="var(--accent)" strokeWidth={2.4 * scale} filter={`url(#${id}-soft)`} />
      <path data-trace d={d} stroke="color-mix(in oklab, var(--accent) 35%, white)" strokeWidth={1.15 * scale} />
    </g>
  );
}
