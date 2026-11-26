import type { Visual } from "@/lib/content/schema";
import { WidgetHost } from "../widgets/WidgetHost";
import { Blocks } from "./Blocks";
import { Compare } from "./Compare";
import { Plot } from "./Plot";
import { Stat } from "./Stat";
import { Timeline } from "./Timeline";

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
      return <WidgetHost widgetId={visual.widgetId} params={visual.params} />;
  }
}
