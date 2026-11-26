import { notFound } from "next/navigation";
import { he } from "@/i18n/he";
import { SECTIONS, accentStyle } from "@/components/sections";
import { WidgetHost } from "@/components/widgets/WidgetHost";
import { WIDGET_IDS } from "@/lib/widgets/registry";

/** `/dev/widgets`, development only: every widget with its default parameters, for a visual check. 404 in production. */
export default function WidgetGalleryPage() {
  // PREVIEW=1 (set only in a design variation's .env.local) keeps the gallery reachable in a production build.
  if (process.env.NODE_ENV === "production" && process.env.PREVIEW !== "1") notFound();
  return (
    <div style={accentStyle(SECTIONS.spark.accent)}>
      <p className="eyebrow">{he.dev.eyebrow}</p>
      <h1 className="mt-1 text-[46px] leading-none font-extrabold tracking-[-0.022em]">{he.dev.title}</h1>
      <p className="mt-2 text-[15px] text-mute">{he.dev.lead}</p>
      <ul className="mt-10 flex flex-col gap-16">
        {WIDGET_IDS.map((id, i) => (
          <li key={id} className="px-2">
            <p dir="ltr" className="mb-3 text-end font-mono text-[11px] text-mute">
              {String(i + 1).padStart(2, "0")} · {id}
            </p>
            <WidgetHost widgetId={id} params={[]} />
          </li>
        ))}
      </ul>
    </div>
  );
}
