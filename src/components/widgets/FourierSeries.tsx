"use client";

import { useMemo } from "react";
import { fourierPartial, type Wave } from "@/lib/widgets/math";
import { Chart, Controls, ParamSlider, Readout, Segmented, accentTrace, faintTrace, linspace, toPoints, type WidgetProps } from "./parts";

const WAVES = ["Square", "Sawtooth", "Triangle"] as const;
const PI = Math.PI;
const T_END = 4 * PI; // two periods

/** The exact target waves over [0, 4π], corners and jumps included. */
const TARGETS: Record<Wave, [number, number][]> = {
  0: [[0, 0], [0, 1], [PI, 1], [PI, -1], [2 * PI, -1], [2 * PI, 1], [3 * PI, 1], [3 * PI, -1], [4 * PI, -1], [4 * PI, 0]],
  1: [[0, 0], [PI, 1], [PI, -1], [3 * PI, 1], [3 * PI, -1], [4 * PI, 0]],
  2: [[0, 0], [PI / 2, 1], [(3 * PI) / 2, -1], [(5 * PI) / 2, 1], [(7 * PI) / 2, -1], [4 * PI, 0]],
};

// Dense enough to draw the 99th harmonic of a 50-term square wave smoothly (about 10 samples per period).
const TS = linspace(0, T_END, 1999); // 2000 samples (linspace returns count + 1)

/** A square, sawtooth or triangle wave (faint) and its partial Fourier sum (accent) over two periods. */
export function FourierSeries(props: WidgetProps) {
  const wave = props.values.wave as Wave;
  const harmonics = props.values.harmonics;
  const partial = useMemo(() => TS.map((t): [number, number] => [t, fourierPartial(wave, harmonics, t)]), [wave, harmonics]);
  const name = WAVES[wave];
  const count = `${harmonics} harmonic${harmonics === 1 ? "" : "s"}`;

  return (
    <>
      <Chart
        label={`${name} wave and the sum of its first ${count}`}
        x={[0, T_END]}
        y={[-1.45, 1.45]}
        xTicks={[
          { at: 0, label: "0" },
          { at: PI, label: "π" },
          { at: 2 * PI, label: "2π" },
          { at: 3 * PI, label: "3π" },
          { at: 4 * PI, label: "4π" },
        ]}
        yTicks={[
          { at: -1, label: "−1" },
          { at: 0, label: "0" },
          { at: 1, label: "1" },
        ]}
        xLabel="t"
        yLabel="f(t)"
      >
        {(s) => (
          <>
            <polyline points={toPoints(TARGETS[wave], s)} {...faintTrace} strokeDasharray="4 3" />
            <polyline points={toPoints(partial, s)} {...accentTrace} />
          </>
        )}
      </Chart>
      <Readout>
        {count} · {name} wave
      </Readout>
      <Controls>
        <Segmented label="Wave" options={WAVES} value={wave} onChange={(v) => props.set("wave", v)} />
        <ParamSlider widget="fourier-series" name="harmonics" {...props} />
      </Controls>
    </>
  );
}
