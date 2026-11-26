import { useId } from "react";
import { he } from "@/i18n/he";
import { dirOf } from "../cards/Bidi";
import { Filament } from "../keynote/Filament";
import { smoothPath } from "../keynote/geometry";

export type PlotProps = {
  /** Sampled `[x, y]` pairs. Null or fewer than two finite points shows "Plot unavailable". */
  points: [number, number][] | null;
  xLabel: string;
  yLabel: string;
  /** Axis ranges. Missing ones come from the data (y with a little headroom). */
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
};

const W = 320;
const H = 200;
const PAD = { left: 24, right: 14, top: 22, bottom: 36 };

/** A tick label: at most two decimals, no trailing zeros, compact for big or tiny values. */
export function tick(n: number): string {
  const a = Math.abs(n);
  if (a !== 0 && (a >= 10000 || a < 0.01)) return n.toExponential(1);
  return String(Number(n.toFixed(2))).replace("-", "−");
}

function range(lo: number, hi: number, pad: number): [number, number] {
  if (hi > lo) return [lo - (hi - lo) * pad, hi + (hi - lo) * pad];
  return [lo - 1, hi + 1];
}

/**
 * A plot as a filament of light on black, drawn the way Today's hero object is (`Filament`): a smooth
 * curve through the stored points (a monotone spline, in the view only), no frame, a faint zero line,
 * two tick labels on x, and one bright dot at the key point (the highest value) labelled with that
 * value. The trace is drawn in from left to right once (a clip rectangle scaled with a transform),
 * then holds still.
 */
export function Plot({ points, xLabel, yLabel, xMin, xMax, yMin, yMax }: PlotProps) {
  const id = useId().replace(/:/g, "");
  const pts = (points ?? []).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (pts.length < 2) {
    return <p className="grid min-h-40 place-items-center text-sm text-mute">{he.widget.plotUnavailable}</p>;
  }

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1] = xMin !== undefined && xMax !== undefined && xMax > xMin ? [xMin, xMax] : range(Math.min(...xs), Math.max(...xs), 0);
  const [y0, y1] = yMin !== undefined && yMax !== undefined && yMax > yMin ? [yMin, yMax] : range(Math.min(...ys), Math.max(...ys), 0.14);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const sx = (x: number) => PAD.left + ((x - x0) / (x1 - x0)) * innerW;
  const sy = (y: number) => PAD.top + (1 - (y - y0) / (y1 - y0)) * innerH;
  const bottom = PAD.top + innerH;
  const line = smoothPath(pts.map(([x, y]): [number, number] => [sx(x), sy(y)]));
  const peak = pts.reduce((best, p) => (p[1] > best[1] ? p : best), pts[0]);
  const [px, py] = [sx(peak[0]), sy(peak[1])];
  const labelLeft = px > W - 70;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={he.widget.plotOf(yLabel, xLabel)} className="block h-auto w-full overflow-visible">
      <defs>
        <clipPath id={`${id}-clip`}>
          <rect className="draw-x" x={PAD.left - 4} y={0} width={innerW + 8} height={H} />
        </clipPath>
        <filter id={`${id}-halo`} filterUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {y0 < 0 && y1 > 0 && <line x1={PAD.left} y1={sy(0)} x2={W - PAD.right} y2={sy(0)} stroke="var(--color-dim)" strokeDasharray="2 4" />}
      <g clipPath={`url(#${id}-clip)`}>
        <Filament d={line} />
      </g>
      <g className="power-on" style={{ animationDelay: "700ms" }}>
        <circle cx={px} cy={py} r="9" fill="var(--accent)" opacity="0.35" filter={`url(#${id}-halo)`} />
        <circle cx={px} cy={py} r="3.2" fill="white" />
        <text x={labelLeft ? px - 9 : px + 9} y={py - 8} textAnchor={labelLeft ? "end" : "start"} fontSize="12" fill="var(--color-ink)" fontFamily="var(--font-mono)">
          {tick(peak[1])}
        </text>
      </g>
      <g fill="var(--color-mute)" fontSize="11" fontFamily="var(--font-mono)">
        <text x={PAD.left} y={bottom + 18} textAnchor="start">
          {tick(x0)}
        </text>
        <text x={W - PAD.right} y={bottom + 18} textAnchor="end">
          {tick(x1)}
        </text>
        <text x={8} y={PAD.top + innerH / 2} textAnchor="middle" direction={dirOf(yLabel)} transform={`rotate(-90 8 ${PAD.top + innerH / 2})`}>
          {yLabel}
        </text>
      </g>
      <text x={PAD.left + innerW / 2} y={bottom + 18} textAnchor="middle" direction={dirOf(xLabel)} fontSize="12" fill="var(--color-mute)">
        {xLabel}
      </text>
    </svg>
  );
}
