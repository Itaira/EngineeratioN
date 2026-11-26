import type { Visual } from "@/lib/content/schema";
import { Bidi } from "../cards/Bidi";

type StatVisual = Extract<Visual, { kind: "stat" }>;

/** One big number in the accent colour and what it counts. */
export function Stat({ value, label }: Pick<StatVisual, "value" | "label">) {
  return (
    <div className="py-6 text-center">
      <p
        dir="auto"
        className="accent-text font-display text-[64px] leading-none font-bold tracking-tight break-words [text-shadow:0_0_32px_color-mix(in_oklab,var(--accent)_50%,transparent)]"
      >
        <Bidi text={value} />
      </p>
      <p dir="auto" className="mx-auto mt-4 max-w-[18rem] text-lg leading-snug text-ink/75">
        <Bidi text={label} />
      </p>
    </div>
  );
}
