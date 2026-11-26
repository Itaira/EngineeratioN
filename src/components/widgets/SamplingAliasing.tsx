"use client";

import { useMemo } from "react";
import { sig } from "@/lib/widgets/format";
import { aliasHz } from "@/lib/widgets/math";
import { he } from "@/i18n/he";
import { Chart, Controls, Ltr, ParamSlider, Readout, Trace, faintTrace, linspace, toPoints, type WidgetProps } from "./parts";

const TS = linspace(0, 1, 600); // one second

/**
 * The true sine (faint), its samples (dots on stems), and the slowest sine through those samples
 * (accent): the frequency the samples appear to have. Below half the sample rate the two coincide.
 */
export function SamplingAliasing(props: WidgetProps) {
  const { signal_hz: f, sample_hz: fs } = props.values;
  const apparent = aliasHz(f, fs);
  // Folded above fs/2, the samples trace the alias with its sign flipped.
  const folded = ((f % fs) + fs) % fs;
  const sign = folded > fs / 2 ? -1 : 1;
  const truth = useMemo(() => TS.map((t): [number, number] => [t, Math.sin(2 * Math.PI * f * t)]), [f]);
  const traced = useMemo(() => TS.map((t): [number, number] => [t, sign * Math.sin(2 * Math.PI * apparent * t)]), [sign, apparent]);
  const samples = Array.from({ length: Math.floor(fs) + 1 }, (_, n): [number, number] => [n / fs, Math.sin((2 * Math.PI * f * n) / fs)]);

  const verdict = f > fs / 2 ? he.widgets.aliased : f === fs / 2 ? he.widgets.nyquist : he.widgets.notAliased;

  return (
    <>
      <Chart
        label={he.widgets.samplingChart(sig(f), sig(fs), sig(apparent))}
        height={170}
        x={[0, 1]}
        y={[-1.3, 1.3]}
        xTicks={[
          { at: 0, label: "0" },
          { at: 0.5, label: "0.5" },
          { at: 1, label: "1 s" },
        ]}
        yTicks={[
          { at: -1, label: "−1" },
          { at: 0, label: "0" },
          { at: 1, label: "1" },
        ]}
        xLabel={he.widgets.timeAxis}
        yLabel={he.widgets.signalAxis}
      >
        {(s) => (
          <>
            <polyline points={toPoints(truth, s)} {...faintTrace} strokeWidth="1.25" />
            <Trace points={toPoints(traced, s)} />
            {samples.map(([t, y], i) => (
              <g key={i}>
                <line x1={s.sx(t)} y1={s.sy(0)} x2={s.sx(t)} y2={s.sy(y)} stroke="currentColor" strokeWidth="1.25" className="text-ink/60" />
                <circle cx={s.sx(t)} cy={s.sy(y)} r="3.5" fill="var(--color-ink)" stroke="var(--accent)" strokeWidth="1.5" />
              </g>
            ))}
          </>
        )}
      </Chart>
      <Readout>
        {he.widgets.appearsAs} <Ltr>{`${sig(apparent)} Hz`}</Ltr> · {verdict}
      </Readout>
      <Controls>
        <ParamSlider widget="sampling-aliasing" name="signal_hz" {...props} />
        <ParamSlider widget="sampling-aliasing" name="sample_hz" {...props} />
      </Controls>
    </>
  );
}
