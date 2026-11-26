import type { Metadata } from "next";
import { he } from "@/i18n/he";
import Link from "next/link";
import { IconArrowRight } from "@/components/keynote/icons";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { PILL_INK } from "@/components/keynote/stage";
import { accentStyle } from "@/components/sections";

export const metadata: Metadata = { title: he.title(he.system.notFound) };

/**
 * A page that does not exist (or a day with no drop): Signal's mast with its arcs dark. No signal.
 * One statement, one way back.
 */
export default function NotFound() {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-4 py-[max(env(safe-area-inset-top),2rem)] lg:max-w-[620px]"
      style={accentStyle("var(--color-signal)")}
    >
      <div aria-hidden="true" className="relative -ms-6 h-[170px] w-[210px]">
        <Luminous drawing={sectionDrawing("signal")} className="size-full" litStyle={{ opacity: 0 }} />
      </div>
      <p className="eyebrow mt-4">
        <span className="text-ink">404</span> · {he.system.notFound}
      </p>
      <h1 className="mt-3 text-[clamp(52px,15.4vw,76px)] leading-[1.0] font-extrabold tracking-[-0.022em]">{he.system.notFoundTitle}</h1>
      <p className="mt-4 max-w-[28ch] text-[18px] leading-snug text-mute">
        <span className="text-ink">{he.system.notFoundInk}</span> {he.system.notFoundQuiet}
      </p>
      <Link href="/" className={`${PILL_INK} mt-8 self-start`}>
        {he.common.backToToday}
        <IconArrowRight className="size-[18px]" />
      </Link>
    </main>
  );
}
