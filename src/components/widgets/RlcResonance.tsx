"use client";

import { useMemo } from "react";
import { sig, si } from "@/lib/widgets/format";
import { rlcGain, rlcQ, rlcResonanceHz } from "@/lib/widgets/math";
import { Chart, Controls, ParamSlider, Readout, accentTrace, linspace, logspace, toPoints, type WidgetProps } from "./parts";

// Fixed axis, so the peak visibly moves. Every resonance the sliders allow (50 Hz to 159 kHz) fits.
const F_RANGE: [number, number] = [10, 1e6];
const F_TICKS = [10, 100, 1e3, 1e4, 1e5, 1e6].map((at) => ({ at, label: si(at, "").replace(" ", "") }));
const GRID = logspace(F_RANGE[0], F_RANGE[1], 260);

/** Frequencies to draw: a log grid plus a dense run across the peak, so even Q in the thousands draws its full height. */
function samples(f0: number, q: number): number[] {
  const half = Math.min(0.9, 4 / q); // ±4 bandwidths, as a fraction of f0
  const peak = linspace(f0 * (1 - half), f0 * (1 + half), 120);
  return [...GRID, ...peak].filter((f) => f >= F_RANGE[0] && f <= F_RANGE[1]).sort((a, b) => a - b);
}

/** A series RLC circuit's current against frequency (log axis), relative to its peak, with f₀ marked. */
export function RlcResonance(props: WidgetProps) {
  const { r_ohm: r, l_mh: l, c_uf: c } = props.values;
  const f0 = rlcResonanceHz(l, c);
  const q = rlcQ(r, l, c);
  const curve = useMemo(() => samples(f0, q).map((f): [number, number] => [f, rlcGain(f, r, l, c)]), [f0, q, r, l, c]);

  return (
    <>
      <Chart
        label={`Response of the series RLC circuit against frequency, peak at ${si(f0, "Hz")}, Q ${sig(q)}`}
        height={180}
        x={F_RANGE}
        xLog
        y={[0, 1.12]}
        xTicks={F_TICKS}
        yTicks={[
          { at: 0, label: "0" },
          { at: Math.SQRT1_2, label: "0.71" },
          { at: 1, label: "1" },
        ]}
        xLabel="frequency (Hz)"
        yLabel="|I| / peak"
        annotations={(s) => (
          <text x={Math.min(s.right - 2, Math.max(s.left + 2, s.sx(f0)))} y={s.top + 2} textAnchor={s.sx(f0) > s.right - 50 ? "end" : s.sx(f0) < s.left + 50 ? "start" : "middle"} fontSize="10" fontWeight="700" fill="var(--accent)">
            {`f₀ ${si(f0, "Hz")}`}
          </text>
        )}
      >
        {(s) => (
          <>
            <line x1={s.left} y1={s.sy(Math.SQRT1_2)} x2={s.right} y2={s.sy(Math.SQRT1_2)} stroke="currentColor" strokeDasharray="2 4" className="text-ink/25" />
            <line x1={s.sx(f0)} y1={s.top + 6} x2={s.sx(f0)} y2={s.bottom} stroke="var(--accent)" strokeOpacity="0.6" strokeDasharray="3 3" />
            <polygon points={toPoints([[F_RANGE[0], 0], ...curve, [F_RANGE[1], 0]], s)} fill="var(--accent)" fillOpacity="0.12" />
            <polyline points={toPoints(curve, s)} {...accentTrace} />
            <circle cx={s.sx(f0)} cy={s.sy(1)} r="4" fill="var(--color-bg)" stroke="var(--accent)" strokeWidth="2" />
          </>
        )}
      </Chart>
      <Readout>
        f₀ = {si(f0, "Hz")} · Q = {sig(q)}
      </Readout>
      <Controls>
        <ParamSlider widget="rlc-resonance" name="r_ohm" {...props} />
        <ParamSlider widget="rlc-resonance" name="l_mh" {...props} />
        <ParamSlider widget="rlc-resonance" name="c_uf" {...props} />
      </Controls>
    </>
  );
}
