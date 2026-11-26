"use client";

import { useId, useState, type CSSProperties } from "react";
import { decimalsOf, fixed } from "@/lib/widgets/format";
import type { ParamSpec } from "@/lib/widgets/registry";

/** Thumb positions on a logarithmic slider. Even, so the midpoint is the geometric mean of the range. */
const LOG_STEPS = 240;

type SliderProps = {
  spec: ParamSpec;
  value: number;
  onChange: (value: number) => void;
  /** Move on a logarithmic scale (for ranges spanning decades, like resistance and capacitance). Needs `spec.min > 0`. */
  log?: boolean;
  /** The value as shown and announced, unit included. Defaults to the value at the step's decimals plus the unit. */
  format?: (value: number) => string;
  /** The one parameter of its widget: its value set at display size above the rail. */
  big?: boolean;
};

/** Rounds to the step and into the range, without float noise (0.30000000000000004 → 0.3). */
function snap(v: number, spec: ParamSpec): number {
  const stepped = Number((Math.round(v / spec.step) * spec.step).toFixed(decimalsOf(spec.step)));
  return Math.min(spec.max, Math.max(spec.min, stepped));
}

function fromLogPosition(pos: number, spec: ParamSpec): number {
  const raw = spec.min * (spec.max / spec.min) ** (pos / LOG_STEPS);
  // Two significant figures keep log values tidy (4.7 kΩ, not 4,732 Ω).
  return snap(Number(raw.toPrecision(2)), spec);
}

function toLogPosition(value: number, spec: ParamSpec): number {
  return Math.round((LOG_STEPS * Math.log(value / spec.min)) / Math.log(spec.max / spec.min));
}

/**
 * A widget slider: a native range input (keyboard-operable, announced with its value and unit) with
 * the label and current value above it. The input is 44px tall for touch and has `touch-action: none`,
 * so dragging it never scrolls the card; its wrapper is `data-no-swipe`, so it never swipes the card.
 * Changes reach `onChange` synchronously on every input event.
 */
export function Slider({ spec, value, onChange, log = false, format, big = false }: SliderProps) {
  const id = useId();
  // On a log slider several thumb positions snap to one value. Remember where the thumb actually is,
  // so it stays under the finger instead of jumping to the snapped value's position.
  const [thumb, setThumb] = useState<number | null>(null);

  const shown = format ? format(value) : `${fixed(value, decimalsOf(spec.step))}${spec.unit ? ` ${spec.unit}` : ""}`;
  const min = log ? 0 : spec.min;
  const max = log ? LOG_STEPS : spec.max;
  const position = log ? (thumb !== null && fromLogPosition(thumb, spec) === value ? thumb : toLogPosition(value, spec)) : value;
  const fill = max > min ? ((position - min) / (max - min)) * 100 : 0;

  function change(raw: string) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    if (log) {
      setThumb(n);
      onChange(fromLogPosition(n, spec));
    } else {
      onChange(snap(n, spec));
    }
  }

  return (
    <div data-no-swipe className="block">
      {/* The value stands clear of the rail, so neither the thumb nor its focus halo ever touches it. */}
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="pb-1 text-[13px] text-mute">
          {spec.label}
        </label>
        <span
          aria-hidden="true"
          dir="auto"
          className={`leading-none tracking-[-0.04em] text-ink tabular-nums ${big ? "text-[52px] font-semibold" : "text-[22px] font-medium"}`}
        >
          {shown}
        </span>
      </div>
      {/* The rail itself is a left-to-right island: low values on the left, as on every axis. */}
      <input
        id={id}
        dir="ltr"
        type="range"
        min={min}
        max={max}
        step={log ? 1 : spec.step}
        value={position}
        aria-valuetext={shown}
        onChange={(e) => change(e.target.value)}
        className={`range h-11 w-full touch-none ${big ? "mt-2" : "-mt-1"}`}
        style={{ "--fill": `${fill}%` } as CSSProperties}
      />
    </div>
  );
}
