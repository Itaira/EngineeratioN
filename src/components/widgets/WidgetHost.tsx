"use client";

import { useCallback, useId, useState, type ComponentType } from "react";
import { he } from "@/i18n/he";
import { decimalsOf } from "@/lib/widgets/format";
import { WIDGETS, clampParams, type WidgetId } from "@/lib/widgets/registry";
import { ComplexPlane } from "./ComplexPlane";
import { Convolution } from "./Convolution";
import { Distribution } from "./Distribution";
import { FourierSeries } from "./FourierSeries";
import { ParticleInBox } from "./ParticleInBox";
import { RcFilter } from "./RcFilter";
import { RlcResonance } from "./RlcResonance";
import { SamplingAliasing } from "./SamplingAliasing";
import type { WidgetProps } from "./parts";

const COMPONENTS: Record<WidgetId, ComponentType<WidgetProps>> = {
  "fourier-series": FourierSeries,
  "complex-plane": ComplexPlane,
  distribution: Distribution,
  "particle-in-box": ParticleInBox,
  "rc-filter": RcFilter,
  "rlc-resonance": RlcResonance,
  convolution: Convolution,
  "sampling-aliasing": SamplingAliasing,
};

const isWidgetId = (id: string): id is WidgetId => Object.hasOwn(WIDGETS, id);

/** The lesson's parameters through `clampParams`, then onto each parameter's step (a switch like `wave` must be whole). */
function initialValues(id: WidgetId, params: { name: string; value: number }[]): Record<string, number> {
  const clamped = clampParams(id, params);
  const specs = WIDGETS[id].params;
  return Object.fromEntries(
    Object.entries(clamped).map(([name, v]) => {
      const { step, min, max } = specs[name];
      const snapped = Number((min + Math.round((v - min) / step) * step).toFixed(decimalsOf(step)));
      return [name, Math.min(max, Math.max(min, snapped))];
    }),
  );
}

/**
 * Hosts one interactive widget on a lesson card: starts from the lesson's parameters (clamped),
 * keeps every change in local state (nothing is saved), and renders the widget's plot, readout and
 * controls under its title. An unknown id renders a quiet fallback instead.
 */
export function WidgetHost({ widgetId, params }: { widgetId: WidgetId; params: { name: string; value: number }[] }) {
  const titleId = useId();
  const known = isWidgetId(widgetId);
  const [values, setValues] = useState<Record<string, number>>(() => (known ? initialValues(widgetId, params) : {}));
  const set = useCallback((name: string, value: number) => setValues((v) => (v[name] === value ? v : { ...v, [name]: value })), []);

  if (!known) {
    return (
      <p className="grid min-h-40 place-items-center px-4 text-center text-sm text-mute">
        {he.widget.unavailable}
      </p>
    );
  }

  const Widget = COMPONENTS[widgetId];
  return (
    <div role="group" aria-labelledby={titleId} className="relative">
      <div className="mb-1 flex items-center gap-2">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_8px_2px_var(--accent)]" />
        <h2 id={titleId} className="text-[13px] font-medium text-ink">
          {he.widgets.titles[widgetId] ?? WIDGETS[widgetId].title}
        </h2>
        <span className="ms-auto text-[12px] text-mute">{he.widget.live}</span>
      </div>
      <Widget values={values} set={set} />
    </div>
  );
}
