"use client";

import { useId, type ReactNode } from "react";
import { si } from "@/lib/widgets/format";
import { WIDGETS, type WidgetId } from "@/lib/widgets/registry";
import { Slider } from "./Slider";

/** What every widget component receives from `WidgetHost`: every parameter's current value and a setter. */
export type WidgetProps = {
  values: Record<string, number>;
  set: (name: string, value: number) => void;
};

/** Parameters whose range spans decades move on a logarithmic slider. */
const LOG_PARAMS = new Set(["r_ohm", "c_uf", "l_mh"]);

/** The slider for one registry parameter: its label, range, step and unit come from `WIDGETS`. */
export function ParamSlider({ widget, name, values, set }: WidgetProps & { widget: WidgetId; name: string }) {
  const spec = WIDGETS[widget].params[name];
  return (
    <Slider
      spec={spec}
      value={values[name]}
      onChange={(v) => set(name, v)}
      log={LOG_PARAMS.has(name)}
      format={spec.unit === "Ω" ? (v) => si(v, "Ω") : undefined}
    />
  );
}

/** A row of mutually exclusive options as native radio buttons (arrow keys move between them). */
export function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: number;
  onChange: (value: number) => void;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-no-swipe
      className="grid gap-1 rounded-full bg-white/[0.06] p-1 ring-1 ring-white/10"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option, i) => (
        <label
          key={option}
          className={`press flex min-h-11 cursor-pointer items-center justify-center rounded-full px-2 text-[13px] font-bold transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[var(--accent)] ${
            value === i ? "accent-solid" : "text-ink/65 hover:text-ink"
          }`}
        >
          <input type="radio" name={name} value={i} checked={value === i} onChange={() => onChange(i)} className="sr-only" />
          {option}
        </label>
      ))}
    </div>
  );
}

/** The widget's one-line result, announced politely as it changes. */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <output aria-live="polite" className="mt-2 block text-center font-display text-[14px] leading-snug font-bold text-ink tabular-nums">
      {children}
    </output>
  );
}

/** The block of sliders and switches under a widget's plot. A gap between them never swipes the card. */
export function Controls({ children }: { children: ReactNode }) {
  return (
    <div data-no-swipe className="mt-3 flex flex-col gap-2">
      {children}
    </div>
  );
}

export const CHART_W = 320;
const PAD = { left: 40, right: 12, top: 10, bottom: 30 };

export type Scales = {
  sx: (x: number) => number;
  sy: (y: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type Tick = { at: number; label: string };

type ChartProps = {
  /** The accessible name of the drawing. */
  label: string;
  height?: number;
  x: [number, number];
  y: [number, number];
  /** Space the x axis by powers of ten. */
  xLog?: boolean;
  xTicks: Tick[];
  yTicks?: Tick[];
  xLabel: string;
  yLabel?: string;
  /** Drawn inside the plot area, clipped to it. */
  children: (s: Scales) => ReactNode;
  /** Drawn on top, unclipped (marker labels that may sit on an edge). */
  annotations?: (s: Scales) => ReactNode;
};

/** An SVG chart in the style of `Plot`: faint grid at the ticks, light axes, labels, scales to the card width. */
export function Chart({ label, height = 180, x, y, xLog = false, xTicks, yTicks = [], xLabel, yLabel, children, annotations }: ChartProps) {
  const clip = useId();
  const left = yLabel ? PAD.left : 28;
  const right = CHART_W - PAD.right;
  const top = PAD.top;
  const bottom = height - PAD.bottom;
  const tx = (v: number) => (xLog ? Math.log10(v) : v);
  const [x0, x1] = [tx(x[0]), tx(x[1])];
  const s: Scales = {
    sx: (v) => left + ((tx(v) - x0) / (x1 - x0)) * (right - left),
    sy: (v) => top + (1 - (v - y[0]) / (y[1] - y[0])) * (bottom - top),
    left,
    right,
    top,
    bottom,
  };

  return (
    <svg viewBox={`0 0 ${CHART_W} ${height}`} role="img" aria-label={label} className="block h-auto w-full overflow-visible select-none">
      <defs>
        <clipPath id={clip}>
          <rect x={left} y={top - 4} width={right - left} height={bottom - top + 8} />
        </clipPath>
      </defs>
      <g stroke="currentColor" strokeWidth="1" className="text-ink/[0.07]">
        {xTicks.map((t) => (
          <line key={`x${t.at}`} x1={s.sx(t.at)} y1={top} x2={s.sx(t.at)} y2={bottom} />
        ))}
        {yTicks.map((t) => (
          <line key={`y${t.at}`} x1={left} y1={s.sy(t.at)} x2={right} y2={s.sy(t.at)} />
        ))}
      </g>
      <g stroke="currentColor" strokeWidth="1" className="text-ink/25">
        <line x1={left} y1={top} x2={left} y2={bottom} />
        <line x1={left} y1={bottom} x2={right} y2={bottom} />
      </g>
      <g clipPath={`url(#${clip})`}>{children(s)}</g>
      {annotations?.(s)}
      <g fill="currentColor" className="text-ink/50" fontSize="10">
        {xTicks.map((t, i) => (
          <text key={`x${t.at}`} x={s.sx(t.at)} y={bottom + 12} textAnchor={i === 0 && s.sx(t.at) <= left + 1 ? "start" : i === xTicks.length - 1 && s.sx(t.at) >= right - 1 ? "end" : "middle"}>
            {t.label}
          </text>
        ))}
        {yTicks.map((t) => (
          <text key={`y${t.at}`} x={left - 5} y={s.sy(t.at) + 3.5} textAnchor="end">
            {t.label}
          </text>
        ))}
      </g>
      <g fill="currentColor" className="text-ink/75" fontSize="11" fontWeight="600">
        <text x={(left + right) / 2} y={height - 3} textAnchor="middle">
          {xLabel}
        </text>
        {yLabel && (
          <text x={9} y={(top + bottom) / 2} textAnchor="middle" transform={`rotate(-90 9 ${(top + bottom) / 2})`}>
            {yLabel}
          </text>
        )}
      </g>
    </svg>
  );
}

/** `[x, y]` data points as an SVG `points` string in chart coordinates. */
export function toPoints(data: [number, number][], s: Scales): string {
  return data.map(([x, y]) => `${s.sx(x).toFixed(1)},${s.sy(y).toFixed(1)}`).join(" ");
}

/** `count + 1` evenly spaced values from `a` to `b`. */
export function linspace(a: number, b: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count);
}

/** `count + 1` values from `a` to `b` evenly spaced on a log scale. */
export function logspace(a: number, b: number, count: number): number[] {
  const la = Math.log10(a);
  const lb = Math.log10(b);
  return Array.from({ length: count + 1 }, (_, i) => 10 ** (la + ((lb - la) * i) / count));
}

/** The main trace: the section accent with a soft glow, as in `Plot`. */
export const accentTrace = {
  fill: "none",
  stroke: "var(--accent)",
  strokeWidth: 2.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  style: { filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--accent) 55%, transparent))" },
} as const;

/** A faint reference trace (the target wave, the true signal). */
export const faintTrace = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinejoin: "round",
  className: "text-ink/30",
} as const;
