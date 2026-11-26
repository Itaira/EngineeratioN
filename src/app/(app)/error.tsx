"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { he } from "@/i18n/he";
import { useEffect } from "react";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { PILL_INK, TEXT_BUTTON } from "@/components/keynote/stage";
import { accentStyle } from "@/components/sections";

/**
 * Any signed-in screen that throws while rendering (the store unreachable, say) lands here instead
 * of a blank page: the spark gap arcing in ember light, one statement, Try again. `retry` re-fetches
 * and re-renders the segment. The error's own message is not shown: in production it is a generic one.
 */
export default function AppError({ error, retry }: { error: unknown; retry: () => void; reset?: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="relative flex flex-col items-start pt-6 lg:max-w-[620px] lg:pt-16" style={accentStyle("var(--color-founder)")}>
      <div aria-hidden="true" className="relative -ms-8 h-[140px] w-[250px]">
        <span className="glow-pool flare inset-x-[25%] inset-y-[20%]" />
        <Luminous drawing={sectionDrawing("founder")} className="size-full" litClassName="power-on" />
      </div>
      <h1 className="relative mt-2 text-[clamp(46px,13.6vw,64px)] leading-[1.0] font-extrabold tracking-[-0.022em]">{he.system.errorTitle}</h1>
      <p className="relative mt-4 max-w-[30ch] text-[18px] leading-snug text-mute">
        <span className="text-ink">{he.system.errorInk}</span> {he.system.errorQuiet}
      </p>
      <button type="button" onClick={() => retry()} className={`${PILL_INK} relative mt-8 px-7`}>
        {he.common.retry}
      </button>
      <Link href="/" className={`${TEXT_BUTTON} -ms-2 mt-2`}>
        {he.common.backToToday}
      </Link>
    </section>
  );
}
