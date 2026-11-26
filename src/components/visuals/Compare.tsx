import type { Visual } from "@/lib/content/schema";
import { he } from "@/i18n/he";
import { Bidi } from "../cards/Bidi";

type CompareVisual = Extract<Visual, { kind: "compare" }>;
type Side = CompareVisual["left"];

function Column({ side, lit }: { side: Side; lit: boolean }) {
  return (
    <div className="relative py-2">
      {lit && <span aria-hidden="true" className="glow-pool -inset-2 opacity-35" />}
      <h3 className={`relative text-[22px] leading-tight font-semibold tracking-[-0.03em] ${lit ? "text-ink" : "text-mute"}`}>
        <Bidi text={side.title} />
      </h3>
      <ul className={`relative mt-3 space-y-2 text-[15px] leading-snug ${lit ? "text-ink" : "text-mute"}`}>
        {side.points.map((p, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden="true" className={`mt-[0.55em] size-1 shrink-0 rounded-full ${lit ? "bg-[var(--accent)] shadow-[0_0_6px_var(--accent)]" : "bg-dim"}`} />
            <span>
              <Bidi text={p} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Two columns side by side, the second one tinted in the accent, with a "vs" badge between them. The
 * grid runs in the page's direction, so in Hebrew the first column is on the right and the lit one on
 * the left.
 */
export function Compare({ left, right }: Pick<CompareVisual, "left" | "right">) {
  return (
    <div className="relative grid grid-cols-2 gap-6">
      <Column side={left} lit={false} />
      <Column side={right} lit />
      <span aria-hidden="true" className="absolute inset-y-2 left-1/2 w-px bg-white/10" />
      <span aria-hidden="true" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black px-1 py-2 font-mono text-[11px] text-mute">
        {he.widgets.versus}
      </span>
    </div>
  );
}
