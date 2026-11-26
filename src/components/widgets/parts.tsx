"use client";

import { useId, type ReactNode } from "react";
import { he } from "@/i18n/he";
import { si } from "@/lib/widgets/format";
import { WIDGETS, type WidgetId } from "@/lib/widgets/registry";
import { dirOf } from "../cards/Bidi";
import { Filament } from "../keynote/Filament";
import { Slider } from "./Slider";

/** What every widget component receives from `WidgetHost`: every parameter's current value and a setter. */
export type WidgetProps = {
  values: Record<string, number>;
  set: (name: string, value: number) => void;
};

/** Parameters whose range spans decades move on a logarithmic slider. */
const LOG_PARAMS = new Set(["r_ohm", "c_uf", "l_mh"]);

/** The slider for one registry parameter: its label, range, step and unit come from `WIDGETS`. */
export function ParamSlider({ widget, name, values, set, big = false }: WidgetProps & { widget: WidgetId; name: string; big?: boolean }) {
  const spec = WIDGETS[widget].params[name];
  // The registry's labels are English (the model reads them); the slider shows the Hebrew one.
  const label = he.widgets.params[widget]?.[name] ?? spec.label;
  return (
    <Slider
      big={big}
      spec={{ ...spec, label }}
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
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option, i) => (
        <label
          key={option}
          className={`press relative flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-full px-2 text-[15px] tracking-[-0.01em] transition-colors duration-300 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[var(--color-ink)] ${
            value === i ? "font-semibold text-ink" : "text-mute hover:text-ink"
          }`}
        >
          <input type="radio" name={name} value={i} checked={value === i} onChange={() => onChange(i)} className="sr-only" />
          {option}
          <span
            aria-hidden="true"
            className={`absolute bottom-1 size-1 rounded-full bg-[var(--accent)] shadow-[0_0_8px_2px_var(--accent)] transition-opacity duration-300 ${value === i ? "opacity-100" : "opacity-0"}`}
          />
        </label>
      ))}
    </div>
  );
}

/**
 * The widget's one-line result, announced politely as it changes. Its direction follows its first
 * word: a Hebrew readout reads right to left with its numbers and units as LTR islands (`Ltr`), a
 * readout that is all symbols ("z = 1.41∠45°") reads left to right.
 */
export function Readout({ children }: { children: ReactNode }) {
  return (
    <output dir="auto" aria-live="polite" className="mt-1 block font-mono text-[12px] leading-snug tracking-tight text-ink tabular-nums">
      {children}
    </output>
  );
}

/** A formula, number or unit inside Hebrew text: kept left to right. */
export function Ltr({ children }: { children: ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}

/** The block of sliders and switches under a widget's plot. A gap between them never swipes the card. */
export function Controls({ children }: { children: ReactNode }) {
  return (
    <div data-no-swipe className="mt-4 flex flex-col gap-3">
      {children}
    </div>
  );
}

export const CHART_W = 320;
const PAD = { left: 40, right: 12, top: 10, bottom: 33 };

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

/**
 * An SVG chart in the style of `Plot`: no frame, one hairline baseline, the ticks as dots of a faint
 * graticule, and only the labels that carry information (values and units), at a readable size.
 * Scales to the card width.
 */
export function Chart({ label, height = 180, x, y, xLog = false, xTicks, yTicks = [], xLabel, yLabel, children, annotations }: ChartProps) {
  const clip = useId();
  const left = yLabel ? PAD.left : 30;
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
      {/* No frame: one hairline baseline, and the ticks as dots of a faint graticule. */}
      <g fill="currentColor" className="text-ink/[0.16]">
        {xTicks.flatMap((t) => yTicks.map((u) => <circle key={`${t.at}:${u.at}`} cx={s.sx(t.at)} cy={s.sy(u.at)} r="0.9" />))}
      </g>
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" strokeWidth="1" className="text-ink/[0.14]" />
      <g clipPath={`url(#${clip})`}>{children(s)}</g>
      {annotations?.(s)}
      <g fill="currentColor" className="text-mute" fontSize="11" fontFamily="var(--font-mono)">
        {xTicks.map((t, i) => (
          <text key={`x${t.at}`} x={s.sx(t.at)} y={bottom + 14} textAnchor={i === 0 && s.sx(t.at) <= left + 1 ? "start" : i === xTicks.length - 1 && s.sx(t.at) >= right - 1 ? "end" : "middle"}>
            {t.label}
          </text>
        ))}
        {yTicks.map((t) => (
          <text key={`y${t.at}`} x={left - 6} y={s.sy(t.at) + 4} textAnchor="end">
            {t.label}
          </text>
        ))}
      </g>
      <g fill="currentColor" className="text-mute" fontSize="11">
        {/* The drawing is left to right; a Hebrew axis label still reads right to left inside it. */}
        <text x={(left + right) / 2} y={height - 2} textAnchor="middle" direction={dirOf(xLabel)}>
          {xLabel}
        </text>
        {yLabel && (
          <text x={9} y={(top + bottom) / 2} textAnchor="middle" direction={dirOf(yLabel)} transform={`rotate(-90 9 ${(top + bottom) / 2})`}>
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

/**
 * The main trace: a filament of the section's light, drawn with the same layers as Today's hero
 * object and the lesson plots (`Filament`). `points` is a `toPoints` string.
 */
export function Trace({ points }: { points: string }) {
  return <Filament d={`M${points.trim().split(/\s+/).join("L")}`} scale={0.85} />;
}

/** A faint reference trace (the target wave, the true signal). */
export const faintTrace = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  strokeLinejoin: "round",
  className: "text-ink/25",
} as const;
