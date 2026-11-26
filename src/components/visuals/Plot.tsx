import { useId } from "react";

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
const PAD = { left: 48, right: 10, top: 10, bottom: 38 };

/** A tick label: at most two decimals, no trailing zeros, compact for big or tiny values. */
export function tick(n: number): string {
  const a = Math.abs(n);
  if (a !== 0 && (a >= 10000 || a < 0.01)) return n.toExponential(1);
  return String(Number(n.toFixed(2)));
}

function range(lo: number, hi: number, pad: number): [number, number] {
  if (hi > lo) return [lo - (hi - lo) * pad, hi + (hi - lo) * pad];
  return [lo - 1, hi + 1];
}

/** A line plot that scales to the card width: the curve in the accent colour, light axes, labels and min/max ticks. */
export function Plot({ points, xLabel, yLabel, xMin, xMax, yMin, yMax }: PlotProps) {
  const clip = useId();
  const pts = (points ?? []).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (pts.length < 2) {
    return (
      <p className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-white/15 text-sm text-ink/50">
        Plot unavailable
      </p>
    );
  }

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1] = xMin !== undefined && xMax !== undefined && xMax > xMin ? [xMin, xMax] : range(Math.min(...xs), Math.max(...xs), 0);
  const dataLo = Math.min(...ys);
  const dataHi = Math.max(...ys);
  const [y0, y1] = yMin !== undefined && yMax !== undefined && yMax > yMin ? [yMin, yMax] : range(dataLo, dataHi, 0.08);
  const yTicks = yMin !== undefined && yMax !== undefined && yMax > yMin ? [y0, y1] : [dataLo, dataHi];

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const sx = (x: number) => PAD.left + ((x - x0) / (x1 - x0)) * innerW;
  const sy = (y: number) => PAD.top + (1 - (y - y0) / (y1 - y0)) * innerH;
  const bottom = PAD.top + innerH;
  const line = pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Plot of ${yLabel} against ${xLabel}`}
      className="block h-auto w-full overflow-visible"
    >
      <defs>
        <clipPath id={clip}>
          <rect x={PAD.left} y={PAD.top - 4} width={innerW} height={innerH + 8} />
        </clipPath>
      </defs>
      <g stroke="currentColor" className="text-ink/20" strokeWidth="1">
        <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={bottom} />
        <line x1={PAD.left} y1={bottom} x2={W - PAD.right} y2={bottom} />
        {y0 < 0 && y1 > 0 && (
          <line x1={PAD.left} y1={sy(0)} x2={W - PAD.right} y2={sy(0)} strokeDasharray="3 4" className="text-ink/15" />
        )}
        {x0 < 0 && x1 > 0 && (
          <line x1={sx(0)} y1={PAD.top} x2={sx(0)} y2={bottom} strokeDasharray="3 4" className="text-ink/15" />
        )}
      </g>
      <polyline
        points={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        clipPath={`url(#${clip})`}
        style={{ filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--accent) 55%, transparent))" }}
      />
      <g fill="currentColor" className="text-ink/50" fontSize="10">
        <text x={PAD.left} y={bottom + 13} textAnchor="start">
          {tick(x0)}
        </text>
        <text x={W - PAD.right} y={bottom + 13} textAnchor="end">
          {tick(x1)}
        </text>
        {yTicks.map((v, i) => (
          <text key={i} x={PAD.left - 5} y={sy(v) + 3.5} textAnchor="end">
            {tick(v)}
          </text>
        ))}
      </g>
      <g fill="currentColor" className="text-ink/75" fontSize="11" fontWeight="600">
        <text x={PAD.left + innerW / 2} y={H - 4} textAnchor="middle">
          {xLabel}
        </text>
        <text x={9} y={PAD.top + innerH / 2} textAnchor="middle" transform={`rotate(-90 9 ${PAD.top + innerH / 2})`}>
          {yLabel}
        </text>
      </g>
    </svg>
  );
}
