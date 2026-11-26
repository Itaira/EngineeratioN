"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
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
      <div aria-hidden="true" className="relative -ml-8 h-[140px] w-[250px]">
        <span className="glow-pool flare inset-x-[25%] inset-y-[20%]" />
        <Luminous drawing={sectionDrawing("founder")} className="size-full" litClassName="power-on" />
      </div>
      <h1 className="relative mt-2 text-[clamp(44px,13vw,60px)] leading-[0.95] font-bold tracking-[-0.05em]">Something went wrong.</h1>
      <p className="relative mt-4 max-w-[30ch] text-[18px] leading-snug text-mute">
        <span className="text-ink">This screen didn&apos;t load.</span> Your drops and progress are safe; try again in a moment.
      </p>
      <button type="button" onClick={() => retry()} className={`${PILL_INK} relative mt-8 px-7`}>
        Try again
      </button>
      <Link href="/" className={`${TEXT_BUTTON} -ml-2 mt-2`}>
        Back to Today
      </Link>
    </section>
  );
}
