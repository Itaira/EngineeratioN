"use client";

import { useMemo } from "react";
import { he } from "@/i18n/he";
import { sig } from "@/lib/widgets/format";
import { binomialPmf, normalPdf, poissonPmf } from "@/lib/widgets/math";
import { Chart, Controls, Ltr, ParamSlider, Readout, Segmented, Trace, linspace, toPoints, type Scales, type Tick, type WidgetProps } from "./parts";

const KINDS = he.widgets.kinds;
const POISSON_MAX_K = 30;
const NORMAL_X: [number, number] = [-10, 10];
// Fixed, so a narrower normal visibly rises (its peak at sd 0.2 is about 2).
const NORMAL_Y: [number, number] = [0, 2.1];

/** The parameters each kind uses, in order. */
const PARAMS_OF = { 0: ["n", "p"], 1: ["mean", "sd"], 2: ["lambda"] } as const;

const tickAt = (at: number, digits = 2): Tick => ({ at, label: sig(at, digits) });

function MeanLine({ s, mean }: { s: Scales; mean: number }) {
  return <line x1={s.sx(mean)} y1={s.top} x2={s.sx(mean)} y2={s.bottom} stroke="currentColor" strokeDasharray="3 4" className="text-ink/60" />;
}

function BarChart({ name, pmf, mean }: { name: string; pmf: number[]; mean: number }) {
  const maxK = pmf.length - 1;
  const peak = Math.max(...pmf);
  const xTicks = [...new Set([0, Math.round(maxK / 2), maxK])].map((v) => tickAt(v, 3));
  return (
    <Chart
      label={he.widgets.barChart(name, sig(mean))}
      x={[-0.6, maxK + 0.6]}
      y={[0, peak * 1.12]}
      xTicks={xTicks}
      yTicks={[tickAt(0), tickAt(peak)]}
      xLabel="k"
      yLabel="P(k)"
    >
      {(s) => {
        const w = Math.max(1, (s.sx(1) - s.sx(0)) * 0.78);
        return (
          <>
            {pmf.map((p, k) => (
              <rect key={k} x={s.sx(k) - w / 2} y={s.sy(p)} width={w} height={Math.max(0, s.bottom - s.sy(p))} rx={Math.min(2, w / 3)} fill="var(--accent)" fillOpacity="0.85" />
            ))}
            <MeanLine s={s} mean={mean} />
          </>
        );
      }}
    </Chart>
  );
}

function NormalChart({ mean, sd }: { mean: number; sd: number }) {
  const curve = useMemo(() => linspace(NORMAL_X[0], NORMAL_X[1], 300).map((x): [number, number] => [x, normalPdf(x, mean, sd)]), [mean, sd]);
  const area: [number, number][] = [[NORMAL_X[0], 0], ...curve, [NORMAL_X[1], 0]];
  return (
    <Chart
      label={he.widgets.normalChart(sig(mean), sig(sd))}
      x={NORMAL_X}
      y={NORMAL_Y}
      xTicks={[-10, -5, 0, 5, 10].map((v) => tickAt(v))}
      yTicks={[tickAt(0), tickAt(1), tickAt(2)]}
      xLabel="x"
      yLabel={he.widgets.density}
    >
      {(s) => (
        <>
          <polygon points={toPoints(area, s)} fill="var(--accent)" fillOpacity="0.16" />
          <Trace points={toPoints(curve, s)} />
          <MeanLine s={s} mean={mean} />
        </>
      )}
    </Chart>
  );
}

/** Binomial and Poisson as bars, the normal as a curve, each with its mean dashed. Only the chosen kind's sliders show. */
export function Distribution(props: WidgetProps) {
  const { values, set } = props;
  const kind = values.kind as 0 | 1 | 2;
  const { n, p, mean, sd, lambda } = values;

  const pmf = useMemo(() => {
    if (kind === 0) return Array.from({ length: n + 1 }, (_, k) => binomialPmf(n, p, k));
    if (kind === 2) return Array.from({ length: POISSON_MAX_K + 1 }, (_, k) => poissonPmf(lambda, k));
    return [];
  }, [kind, n, p, lambda]);

  const stats = kind === 0 ? { mean: n * p, sd: Math.sqrt(n * p * (1 - p)) } : kind === 1 ? { mean, sd } : { mean: lambda, sd: Math.sqrt(lambda) };

  return (
    <>
      {kind === 1 ? <NormalChart mean={mean} sd={sd} /> : <BarChart name={KINDS[kind]} pmf={pmf} mean={stats.mean} />}
      <Readout>
        {he.widgets.meanSd} <Ltr>{sig(stats.mean)}</Ltr> · {he.widgets.sd} <Ltr>{sig(stats.sd)}</Ltr>
      </Readout>
      <Controls>
        <Segmented label={he.widgets.kind} options={KINDS} value={kind} onChange={(v) => set("kind", v)} />
        {PARAMS_OF[kind].map((name) => (
          <ParamSlider key={name} widget="distribution" name={name} {...props} />
        ))}
      </Controls>
    </>
  );
}
