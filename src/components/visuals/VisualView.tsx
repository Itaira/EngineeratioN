import type { Visual } from "@/lib/content/schema";
import { WIDGETS, type WidgetId } from "@/lib/widgets/registry";
import { Blocks } from "./Blocks";
import { Compare } from "./Compare";
import { Plot } from "./Plot";
import { Stat } from "./Stat";
import { Timeline } from "./Timeline";

/** Stand-in for an interactive widget until Task 14's WidgetHost replaces it (the one `widget` case below). */
function WidgetPlaceholder({ widgetId }: { widgetId: WidgetId }) {
  const spec = WIDGETS[widgetId];
  return (
    <div className="rounded-2xl border border-dashed border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-white/[0.03] p-5 text-center">
      <span aria-hidden="true" className="accent-badge mx-auto grid size-14 place-items-center rounded-2xl text-3xl">
        🎛️
      </span>
      <p className="accent-text mt-4 text-[11px] font-bold tracking-[0.16em] uppercase">Interactive widget</p>
      <h3 className="mt-1 font-display text-xl font-bold">{spec?.title ?? "Widget"}</h3>
      {spec && <p className="mt-2 text-sm leading-snug text-ink/60">{spec.description}</p>}
      <p className="mt-4 text-xs font-semibold text-ink/45">The sliders arrive in the next update.</p>
    </div>
  );
}

/** Renders any lesson visual. */
export function VisualView({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case "plot":
      return <Plot points={visual.points} xLabel={visual.xLabel} yLabel={visual.yLabel} xMin={visual.xMin} xMax={visual.xMax} />;
    case "blocks":
      return <Blocks nodes={visual.nodes} edges={visual.edges} />;
    case "compare":
      return <Compare left={visual.left} right={visual.right} />;
    case "stat":
      return <Stat value={visual.value} label={visual.label} />;
    case "timeline":
      return <Timeline events={visual.events} />;
    case "widget":
      return <WidgetPlaceholder widgetId={visual.widgetId} />;
  }
}
