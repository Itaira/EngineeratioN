"use client";

import { si } from "@/lib/widgets/format";
import { rcCutoffHz, rcGainDb } from "@/lib/widgets/math";
import { Chart, Controls, ParamSlider, Readout, accentTrace, faintTrace, linspace, logspace, toPoints, type WidgetProps } from "./parts";

// Fixed axes, so the cutoff visibly moves. Every cutoff the sliders allow (16 mHz to 159 kHz) fits.
const F_RANGE: [number, number] = [0.01, 1e6];
const F_TICKS = [
  { at: 0.01, label: "0.01" },
  { at: 1, label: "1" },
  { at: 100, label: "100" },
  { at: 1e4, label: "10k" },
  { at: 1e6, label: "1M" },
];
const DB_RANGE: [number, number] = [-63, 4];
const DB_TICKS = [0, -20, -40, -60].map((at) => ({ at, label: at === 0 ? "0" : `−${-at}` }));
const FS = logspace(F_RANGE[0], F_RANGE[1], 240);
// The step response over five time constants: the same shape for every RC, only the time scale changes.
const STEP: [number, number][] = linspace(0, 5, 120).map((u) => [u, 1 - Math.exp(-u)]);

/**
 * An RC low-pass: its gain in dB against frequency (log axis) with the cutoff marked, and under it the
 * step response over five time constants with τ marked.
 */
export function RcFilter(props: WidgetProps) {
  const { r_ohm: r, c_uf: c } = props.values;
  const fc = rcCutoffHz(r, c);
  const tau = r * c * 1e-6; // seconds
  const bode = FS.map((f): [number, number] => [f, rcGainDb(f, r, c)]);

  return (
    <>
      <Chart
        label={`Gain of the RC low-pass against frequency, cutoff ${si(fc, "Hz")}`}
        height={160}
        x={F_RANGE}
        xLog
        y={DB_RANGE}
        xTicks={F_TICKS}
        yTicks={DB_TICKS}
        xLabel="frequency (Hz)"
        yLabel="gain (dB)"
        annotations={(s) => (
          <text x={Math.min(s.right - 2, Math.max(s.left + 2, s.sx(fc)))} y={s.top + 2} textAnchor={s.sx(fc) > s.right - 50 ? "end" : s.sx(fc) < s.left + 50 ? "start" : "middle"} fontSize="10" fontWeight="700" fill="var(--accent)">
            {`fc ${si(fc, "Hz")}`}
          </text>
        )}
      >
        {(s) => (
          <>
            <line x1={s.left} y1={s.sy(-3)} x2={s.right} y2={s.sy(-3)} stroke="currentColor" strokeDasharray="2 4" className="text-ink/25" />
            <line x1={s.sx(fc)} y1={s.top + 6} x2={s.sx(fc)} y2={s.bottom} stroke="var(--accent)" strokeOpacity="0.6" strokeDasharray="3 3" />
            <polyline points={toPoints(bode, s)} {...accentTrace} />
            <circle cx={s.sx(fc)} cy={s.sy(-3)} r="4" fill="var(--color-bg)" stroke="var(--accent)" strokeWidth="2" />
          </>
        )}
      </Chart>
      <div className="mt-2">
        <Chart
          label={`Step response: the output reaches 63% after one time constant, ${si(tau, "s")}`}
          height={108}
          x={[0, 5]}
          y={[0, 1.12]}
          xTicks={[
            { at: 0, label: "0" },
            { at: 1, label: `τ = ${si(tau, "s")}` },
            { at: 5, label: si(5 * tau, "s") },
          ]}
          yTicks={[
            { at: 0, label: "0" },
            { at: 0.632, label: "63%" },
            { at: 1, label: "1" },
          ]}
          xLabel="time after a 1 V step"
          yLabel="v out (V)"
        >
          {(s) => (
            <>
              <polyline points={toPoints([[0, 0], [0, 1], [5, 1]], s)} {...faintTrace} strokeDasharray="4 3" />
              <polyline points={toPoints(STEP, s)} {...accentTrace} />
              <circle cx={s.sx(1)} cy={s.sy(1 - Math.exp(-1))} r="3.5" fill="var(--color-bg)" stroke="var(--accent)" strokeWidth="2" />
            </>
          )}
        </Chart>
      </div>
      <Readout>
        Cutoff {si(fc, "Hz")} · τ = {si(tau, "s")}
      </Readout>
      <Controls>
        <ParamSlider widget="rc-filter" name="r_ohm" {...props} />
        <ParamSlider widget="rc-filter" name="c_uf" {...props} />
      </Controls>
    </>
  );
}
