import type { Visual } from "@/lib/content/schema";
import { Bidi } from "../cards/Bidi";

type TimelineVisual = Extract<Visual, { kind: "timeline" }>;

/** Events top to bottom on a line, each with an accent dot. */
export function Timeline({ events }: Pick<TimelineVisual, "events">) {
  return (
    <ol className="relative ms-2 border-s border-white/10">
      {events.map((e, i) => (
        <li key={i} className="relative pb-5 ps-6 last:pb-0">
          <span aria-hidden="true" className="absolute top-1.5 -start-[4px] size-[7px] rounded-full bg-[color-mix(in_oklab,var(--accent)_40%,white)] shadow-[0_0_10px_2px_var(--accent)]" />
          <p className="font-mono text-[13px] leading-tight tracking-tight text-ink">
            <Bidi text={e.when} />
          </p>
          <p className="mt-1 text-[16px] leading-snug text-mute">
            <Bidi text={e.what} />
          </p>
        </li>
      ))}
    </ol>
  );
}
