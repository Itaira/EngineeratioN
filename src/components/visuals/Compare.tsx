import type { Visual } from "@/lib/content/schema";
import { Bidi } from "../cards/Bidi";

type CompareVisual = Extract<Visual, { kind: "compare" }>;
type Side = CompareVisual["left"];

function Column({ side, lit }: { side: Side; lit: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${lit ? "chip ring-1 ring-[color-mix(in_oklab,var(--accent)_30%,transparent)]" : "bg-white/[0.05] ring-1 ring-white/10"}`}>
      <h3 dir="auto" className={`font-display text-[17px] leading-tight font-bold ${lit ? "" : "text-ink"}`}>
        <Bidi text={side.title} />
      </h3>
      <ul className="mt-3 space-y-2 text-sm leading-snug text-ink/80">
        {side.points.map((p, i) => (
          <li key={i} dir="auto" className="flex gap-2">
            <span aria-hidden="true" className={lit ? "accent-text" : "text-ink/40"}>
              •
            </span>
            <span>
              <Bidi text={p} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Two columns side by side, the right one tinted in the accent, with a "vs" badge between them. */
export function Compare({ left, right }: Pick<CompareVisual, "left" | "right">) {
  return (
    <div className="relative grid grid-cols-2 gap-3">
      <Column side={left} lit={false} />
      <Column side={right} lit />
      <span
        aria-hidden="true"
        className="accent-solid absolute -top-4 left-1/2 grid size-8 -translate-x-1/2 place-items-center rounded-full font-display text-[11px] font-bold uppercase"
      >
        vs
      </span>
    </div>
  );
}
