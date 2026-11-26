"use client";

import { useMemo, useState } from "react";
import { fixed, sig } from "@/lib/widgets/format";
import { rectConvolution } from "@/lib/widgets/math";
import type { ParamSpec } from "@/lib/widgets/registry";
import { Slider } from "./Slider";
import { Chart, Controls, ParamSlider, Readout, accentTrace, faintTrace, linspace, toPoints, type Tick, type WidgetProps } from "./parts";

const X: [number, number] = [-4, 4];
const X_TICKS: Tick[] = [-4, -2, 0, 2, 4].map((at) => ({ at, label: at < 0 ? `−${-at}` : String(at) }));
const TS = linspace(X[0], X[1], 320);

/** The scrubber for the shift. Local to the widget: it is not a lesson parameter. */
const SHIFT: ParamSpec = { label: "Shift t", min: -3.5, max: 3.5, default: -0.8, step: 0.05, unit: "" };

const rect = (center: number, width: number, height = 1): [number, number][] => [
  [center - width / 2, 0],
  [center - width / 2, height],
  [center + width / 2, height],
  [center + width / 2, 0],
];

/**
 * Pulse A stays put while pulse B slides to t; their overlap is shaded. Under them the output
 * (A * B)(t) builds up to the current t (the rest is a faint preview) into a triangle or trapezoid.
 */
export function Convolution(props: WidgetProps) {
  const { width_a: a, width_b: b } = props.values;
  const [t, setT] = useState(SHIFT.default);
  const area = rectConvolution(a, b, t);
  const output = useMemo(() => TS.map((x): [number, number] => [x, rectConvolution(a, b, x)]), [a, b]);
  const built: [number, number][] = [...output.filter(([x]) => x < t), [t, area]];
  const yMax = Math.max(1, Math.min(a, b)) * 1.2;
  const lo = Math.max(-a / 2, t - b / 2);

  return (
    <>
      <Chart label={`Pulse A of width ${sig(a)} and pulse B of width ${sig(b)} shifted to t = ${fixed(t, 2)}`} height={118} x={X} y={[0, 1.35]} xTicks={X_TICKS} xLabel="τ">
        {(s) => (
          <>
            {area > 0 && <rect x={s.sx(lo)} y={s.sy(1)} width={s.sx(lo + area) - s.sx(lo)} height={s.sy(0) - s.sy(1)} fill="var(--accent)" fillOpacity="0.35" />}
            <polyline points={toPoints(rect(0, a), s)} fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="2" className="text-ink/60" />
            <polyline points={toPoints(rect(t, b), s)} {...accentTrace} />
            <text x={s.sx(0)} y={s.sy(1) - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" className="text-ink/60">
              A
            </text>
            <text x={s.sx(t)} y={s.sy(1) - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent)">
              B
            </text>
          </>
        )}
      </Chart>
      <div className="mt-1">
        <Chart
          label={`The output so far: overlap area ${sig(area)} at t = ${fixed(t, 2)}`}
          height={124}
          x={X}
          y={[0, yMax]}
          xTicks={X_TICKS}
          yTicks={[
            { at: 0, label: "0" },
            { at: Math.min(a, b), label: sig(Math.min(a, b)) },
          ]}
          xLabel="t"
          yLabel="(A ∗ B)(t)"
        >
          {(s) => (
            <>
              <polyline points={toPoints(output, s)} {...faintTrace} strokeDasharray="3 4" />
              <polyline points={toPoints(built, s)} {...accentTrace} />
              <line x1={s.sx(t)} y1={s.top} x2={s.sx(t)} y2={s.bottom} stroke="var(--accent)" strokeOpacity="0.4" strokeDasharray="2 3" />
              <circle cx={s.sx(t)} cy={s.sy(area)} r="4.5" fill="var(--accent)" />
            </>
          )}
        </Chart>
      </div>
      <Readout>
        Overlap area {sig(area)} at t = {fixed(t, 2)}
      </Readout>
      <Controls>
        <Slider spec={SHIFT} value={t} onChange={setT} />
        <ParamSlider widget="convolution" name="width_a" {...props} />
        <ParamSlider widget="convolution" name="width_b" {...props} />
      </Controls>
    </>
  );
}
