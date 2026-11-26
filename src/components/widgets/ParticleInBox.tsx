"use client";

import { useMemo } from "react";
import { sig, subscript } from "@/lib/widgets/format";
import { boxEnergyEv, boxWavefunction } from "@/lib/widgets/math";
import { WIDGETS } from "@/lib/widgets/registry";
import { Chart, Controls, ParamSlider, Readout, accentTrace, linspace, toPoints, type WidgetProps } from "./parts";

const LEVELS = Array.from({ length: WIDGETS["particle-in-box"].params.n.max }, (_, i) => i + 1);
const U = linspace(0, 1, 240); // position as a fraction of the box width
// The energy ruler spans every level at every width: 0.015 eV (n 1, 5 nm) to 1.35 keV (n 6, 0.1 nm).
const E_RANGE: [number, number] = [0.01, 2000];
const E_TICKS = [0.01, 0.1, 1, 10, 100, 1000].map((at) => ({ at, label: at >= 1000 ? "1k" : String(at) }));

/**
 * ψ (accent) and |ψ|² (filled) across the box, both scaled to a peak of 1 so their shape reads at
 * any width, and under them an energy ruler (log scale, in eV) with every level for this width.
 * Narrowing the box slides the whole ladder up as 1/L².
 */
export function ParticleInBox(props: WidgetProps) {
  const { n, width_nm: width } = props.values;
  const peak = Math.sqrt(2 / width);
  const { psi, density } = useMemo(() => {
    const psi = U.map((u): [number, number] => [u, boxWavefunction(n, width, u * width) / peak]);
    return { psi, density: psi.map(([u, y]): [number, number] => [u, y * y]) };
  }, [n, width, peak]);
  const energy = boxEnergyEv(n, width);

  return (
    <>
      <Chart
        label={`Level ${n} wavefunction and probability density in a ${sig(width)} nm box`}
        height={170}
        x={[0, 1]}
        y={[-1.15, 1.15]}
        xTicks={[
          { at: 0, label: "0" },
          { at: 0.5, label: "L/2" },
          { at: 1, label: `${sig(width)} nm` },
        ]}
        yTicks={[
          { at: -1, label: "−1" },
          { at: 0, label: "0" },
          { at: 1, label: "1" },
        ]}
        xLabel="position x"
        yLabel="ψ, |ψ|² (scaled)"
        annotations={(s) => (
          <g fontSize="11" fontWeight="700">
            <text x={s.right - 4} y={s.top + 10} textAnchor="end" fill="var(--accent)">
              ψ
            </text>
            <text x={s.right - 18} y={s.top + 10} textAnchor="end" fill="currentColor" className="text-ink/55">
              |ψ|²
            </text>
          </g>
        )}
      >
        {(s) => (
          <>
            <polygon points={toPoints([[0, 0], ...density, [1, 0]], s)} fill="currentColor" className="text-ink/15" />
            <polyline points={toPoints(density, s)} fill="none" stroke="currentColor" strokeWidth="1.25" className="text-ink/45" />
            <line x1={s.left} y1={s.sy(0)} x2={s.right} y2={s.sy(0)} stroke="currentColor" strokeDasharray="3 4" className="text-ink/20" />
            <polyline points={toPoints(psi, s)} {...accentTrace} />
            {/* The walls. */}
            <line x1={s.sx(0) + 2} y1={s.top} x2={s.sx(0) + 2} y2={s.bottom} stroke="currentColor" strokeWidth="4" className="text-ink/60" />
            <line x1={s.sx(1) - 2} y1={s.top} x2={s.sx(1) - 2} y2={s.bottom} stroke="currentColor" strokeWidth="4" className="text-ink/60" />
          </>
        )}
      </Chart>
      <div className="mt-1">
        <Chart label={`Energy levels for this box, level ${n} at ${sig(energy)} electronvolts`} height={62} x={E_RANGE} xLog y={[0, 1]} xTicks={E_TICKS} xLabel="energy (eV, log scale)">
          {(s) =>
            LEVELS.map((level) => {
              const at = s.sx(boxEnergyEv(level, width));
              const on = level === n;
              return (
                <g key={level}>
                  <line x1={at} y1={s.sy(on ? 0.95 : 0.7)} x2={at} y2={s.bottom} stroke={on ? "var(--accent)" : "currentColor"} strokeWidth={on ? 3 : 1.5} className={on ? undefined : "text-ink/40"} />
                  {on && <circle cx={at} cy={s.sy(0.95)} r="3.5" fill="var(--accent)" />}
                </g>
              );
            })
          }
        </Chart>
      </div>
      <Readout>
        E{subscript(n)} = {sig(energy)} eV · n = {n}
      </Readout>
      <Controls>
        <ParamSlider widget="particle-in-box" name="n" {...props} />
        <ParamSlider widget="particle-in-box" name="width_nm" {...props} />
      </Controls>
    </>
  );
}
