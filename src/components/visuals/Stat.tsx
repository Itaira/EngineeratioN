import type { Visual } from "@/lib/content/schema";
import { Bidi } from "../cards/Bidi";

type StatVisual = Extract<Visual, { kind: "stat" }>;

/** One big number in the accent colour and what it counts. */
export function Stat({ value, label }: Pick<StatVisual, "value" | "label">) {
  return (
    <div className="py-6 text-center">
      <p
        dir="auto"
        className="text-[72px] leading-none font-semibold tracking-[-0.05em] break-words text-[color-mix(in_oklab,var(--accent)_30%,white)] [text-shadow:0_0_24px_var(--accent),0_0_60px_color-mix(in_oklab,var(--accent)_45%,transparent)]"
      >
        <Bidi text={value} />
      </p>
      <p dir="auto" className="mx-auto mt-4 max-w-[18rem] text-[17px] leading-snug text-mute">
        <Bidi text={label} />
      </p>
    </div>
  );
}
