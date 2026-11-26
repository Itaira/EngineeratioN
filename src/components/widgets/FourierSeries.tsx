"use client";

import { useMemo } from "react";
import { fourierPartial, type Wave } from "@/lib/widgets/math";
import { he } from "@/i18n/he";
import { WIDGETS } from "@/lib/widgets/registry";
import { Chart, Controls, Ltr, ParamSlider, Readout, Segmented, Trace, faintTrace, linspace, toPoints, type WidgetProps } from "./parts";

const WAVES = he.widgets.waves;
const PI = Math.PI;
const T_END = 4 * PI; // two periods
const MAX_TERMS = WIDGETS["fourier-series"].params.harmonics.max;

/** The exact target waves over [0, 4π], corners and jumps included. */
const TARGETS: Record<Wave, [number, number][]> = {
  0: [[0, 0], [0, 1], [PI, 1], [PI, -1], [2 * PI, -1], [2 * PI, 1], [3 * PI, 1], [3 * PI, -1], [4 * PI, -1], [4 * PI, 0]],
  1: [[0, 0], [PI, 1], [PI, -1], [3 * PI, 1], [3 * PI, -1], [4 * PI, 0]],
  2: [[0, 0], [PI / 2, 1], [(3 * PI) / 2, -1], [(5 * PI) / 2, 1], [(7 * PI) / 2, -1], [4 * PI, 0]],
};

// Dense enough to draw the 99th harmonic of a 50-term square wave smoothly (about 10 samples per period).
const TS = linspace(0, T_END, 1999); // 2000 samples (linspace returns count + 1)
// The separate harmonics behind the sum are faint threads: fewer samples are plenty.
const TS_THREAD = linspace(0, T_END, 399);
const THREADS = 5;

/** The k-th term of the series on its own (the difference of two partial sums, so the maths stays in math.ts). */
const term = (wave: Wave, k: number, t: number) => fourierPartial(wave, k, t) - fourierPartial(wave, k - 1, t);

/** Which harmonic number the k-th term is, and how tall it stands relative to the first. */
function line(wave: Wave, k: number): { n: number; height: number } {
  if (wave === 1) return { n: k, height: 1 / k };
  const n = 2 * k - 1;
  return { n, height: wave === 0 ? 1 / n : 1 / (n * n) };
}

/**
 * The spectrum under the wave: one line of light per harmonic in the sum, at its harmonic number,
 * as tall as its share. The ones not yet added wait as dark stubs, so dragging the slider visibly
 * stacks more sines in.
 */
function Spectrum({ wave, harmonics }: { wave: Wave; harmonics: number }) {
  const W = 320;
  const base = 50;
  const lastN = line(wave, MAX_TERMS).n;
  const x = (n: number) => 30 + ((n - 1) / (lastN - 1)) * (W - 44);
  return (
    <svg viewBox={`0 0 ${W} 68`} role="img" aria-label={he.widgets.spectrum(he.widgets.harmonics(harmonics))} className="mt-1 block h-auto w-full overflow-visible">
      <line x1={30} y1={base} x2={W - 14} y2={base} stroke="currentColor" className="text-ink/[0.14]" />
      {Array.from({ length: MAX_TERMS }, (_, i) => {
        const { n, height } = line(wave, i + 1);
        const on = i < harmonics;
        const h = Math.max(2, 40 * height);
        return (
          <line
            key={i}
            x1={x(n)}
            x2={x(n)}
            y1={base}
            y2={base - (on ? h : Math.min(h, 3))}
            strokeWidth={on ? 1.6 : 1}
            strokeLinecap="round"
            stroke={on ? "color-mix(in oklab, var(--accent) 75%, white)" : "var(--color-dim)"}
            style={on ? { filter: "drop-shadow(0 0 3px var(--accent))" } : undefined}
          />
        );
      })}
      <g fill="currentColor" className="text-mute" fontSize="11" fontFamily="var(--font-mono)">
        <text x={30} y={base + 14} textAnchor="middle">
          1
        </text>
        <text x={W - 14} y={base + 14} textAnchor="end">
          {lastN}
        </text>
        <text x={(30 + W - 14) / 2} y={base + 14} textAnchor="middle">
          {he.widgets.harmonic}
        </text>
      </g>
    </svg>
  );
}

/**
 * A square, sawtooth or triangle wave (faint, dashed), the first few harmonics as faint threads, and
 * their partial sum as a filament of light over two periods; under it the spectrum of what is in the
 * sum. One luminous rail adds harmonics; the value sits above it at display size.
 */
export function FourierSeries(props: WidgetProps) {
  const wave = props.values.wave as Wave;
  const harmonics = props.values.harmonics;
  const partial = useMemo(() => TS.map((t): [number, number] => [t, fourierPartial(wave, harmonics, t)]), [wave, harmonics]);
  const threads = useMemo(
    () => Array.from({ length: Math.min(THREADS, harmonics) }, (_, i) => TS_THREAD.map((t): [number, number] => [t, term(wave, i + 1, t)])),
    [wave, harmonics],
  );
  const name = WAVES[wave];
  const count = he.widgets.harmonics(harmonics);

  return (
    <>
      <Chart
        label={he.widgets.fourierChart(name, count)}
        x={[0, T_END]}
        y={[-1.45, 1.45]}
        xTicks={[
          { at: 0, label: "0" },
          { at: 2 * PI, label: "2π" },
          { at: 4 * PI, label: "4π" },
        ]}
        yTicks={[
          { at: -1, label: "−1" },
          { at: 0, label: "0" },
          { at: 1, label: "1" },
        ]}
        xLabel="t"
      >
        {(s) => (
          <>
            <polyline points={toPoints(TARGETS[wave], s)} {...faintTrace} strokeDasharray="3 4" />
            {threads.map((pts, i) => (
              <polyline key={i} points={toPoints(pts, s)} fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity={0.42 - i * 0.06} />
            ))}
            <Trace points={toPoints(partial, s)} />
          </>
        )}
      </Chart>
      <Spectrum wave={wave} harmonics={harmonics} />
      <Readout>
        <Ltr>{harmonics}</Ltr> {he.widgets.harmonicWord(harmonics)} · {he.widgets.waveName(name)}
      </Readout>
      <Controls>
        <Segmented label={he.widgets.wave} options={WAVES} value={wave} onChange={(v) => props.set("wave", v)} />
        <ParamSlider widget="fourier-series" name="harmonics" big {...props} />
      </Controls>
    </>
  );
}
