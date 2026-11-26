import { notFound } from "next/navigation";
import { SECTIONS, accentStyle } from "@/components/sections";
import { WidgetHost } from "@/components/widgets/WidgetHost";
import { WIDGET_IDS } from "@/lib/widgets/registry";

/** `/dev/widgets`, development only: every widget with its default parameters, for a visual check. 404 in production. */
export default function WidgetGalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div style={accentStyle(SECTIONS.spark.accent)}>
      <h1 className="font-display text-2xl font-bold tracking-tight">Widget gallery</h1>
      <p className="mt-1 text-sm text-ink/55">Development only. Each widget with its default parameters.</p>
      <ul className="mt-6 flex flex-col gap-8">
        {WIDGET_IDS.map((id) => (
          <li key={id} className="tile px-6 py-5">
            <p className="mb-3 font-mono text-[11px] text-ink/45">{id}</p>
            <WidgetHost widgetId={id} params={[]} />
          </li>
        ))}
      </ul>
    </div>
  );
}
