import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@/components/keynote/icons";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { PILL_INK } from "@/components/keynote/stage";
import { accentStyle } from "@/components/sections";

export const metadata: Metadata = { title: "Not found · Engineeration" };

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
      <div aria-hidden="true" className="relative -ml-6 h-[170px] w-[210px]">
        <Luminous drawing={sectionDrawing("signal")} className="size-full" litStyle={{ opacity: 0 }} />
      </div>
      <p className="eyebrow mt-4">
        <span className="text-ink">404</span> · Not found
      </p>
      <h1 className="mt-3 text-[clamp(50px,15vw,72px)] leading-[0.94] font-bold tracking-[-0.05em]">No signal.</h1>
      <p className="mt-4 max-w-[28ch] text-[18px] leading-snug text-mute">
        <span className="text-ink">There&apos;s nothing at this address.</span> Maybe that day had no drop, or the link is old.
      </p>
      <Link href="/" className={`${PILL_INK} mt-8 self-start`}>
        Back to Today
        <IconArrowRight className="size-[18px]" />
      </Link>
    </main>
  );
}
