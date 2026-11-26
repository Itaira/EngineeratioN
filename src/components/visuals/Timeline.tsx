import type { Visual } from "@/lib/content/schema";
import { Bidi } from "../cards/Bidi";

type TimelineVisual = Extract<Visual, { kind: "timeline" }>;

/** Events top to bottom on a line, each with an accent dot. */
export function Timeline({ events }: Pick<TimelineVisual, "events">) {
  return (
    <ol className="relative ml-2 border-l border-white/15">
      {events.map((e, i) => (
        <li key={i} className="relative pb-5 pl-6 last:pb-0">
          <span aria-hidden="true" className="accent-solid absolute top-1.5 -left-[6px] size-[11px] rounded-full" />
          <p dir="auto" className="accent-text font-display text-[15px] leading-tight font-bold">
            <Bidi text={e.when} />
          </p>
          <p dir="auto" className="mt-1 text-[15px] leading-snug text-ink/80">
            <Bidi text={e.what} />
          </p>
        </li>
      ))}
    </ol>
  );
}
