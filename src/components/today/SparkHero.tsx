"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { he } from "@/i18n/he";
import type { Lesson } from "@/lib/content/schema";
import { dirOf } from "../cards/Bidi";
import { Luminous } from "../keynote/Luminous";
import { WordLight, statement } from "../keynote/WordLight";
import { beginLaunch } from "../keynote/launch";
import { sectionDrawing } from "../keynote/objects";
import { accentStyle } from "../sections";
import { useOffscreen } from "../keynote/useOffscreen";
import { DoneMark } from "./DoneMark";

type SparkHeroProps = {
  /** Where the hero goes; `null` when Spark failed (it says so and is not a link). */
  href: string | null;
  /** "Thursday", from the drop's date; left out where the screen already names the day (a past drop). */
  weekday?: string;
  lesson: Lesson | null;
  /** "4 min · 8 cards". */
  meta?: string;
  done?: boolean;
  /** Fill the height it is given: the object floats in the middle and the statement sinks to the bottom. */
  grow?: boolean;
};

/**
 * The launch: the day's concept as an object of light (lit from darkness on arrival), a very large
 * statement that lights word by word, and the course and length in small grey type. The whole block
 * is the link into the lesson. Everything is CSS-animated, so the text is there before any script.
 */
export function SparkHero({ href, weekday, lesson, meta, done = false, grow = false }: SparkHeroProps) {
  const objectRef = useRef<HTMLDivElement>(null);
  const stage = useOffscreen<HTMLDivElement>();
  const off = href === null || lesson === null;
  const drawing = useMemo(() => sectionDrawing("spark", lesson), [lesson]);

  const object = (
    // With `grow` (Today's first screen) the object takes the height left over, up to 224px, so the
    // statement, the stats, their one-line invitation and the Start pill all fit on a short phone (a
    // 120px floor); the drawing scales down with it.
    <div ref={stage} className={`relative -mx-4 py-5 ${grow ? "min-h-[120px] flex-1" : "h-[264px]"}`}>
      <div className="absolute inset-x-0 top-1/2 h-[min(224px,calc(100%-40px))] -translate-y-1/2">
        <div aria-hidden="true" className="glow-pool breathe inset-x-[8%] inset-y-[10%] opacity-90" style={off ? { display: "none" } : undefined} />
        <div ref={objectRef} data-spark-object className="absolute inset-x-2 inset-y-0">
          <Luminous
            drawing={drawing}
            className="size-full"
            litClassName={off ? "" : "power-on"}
            litStyle={off ? { opacity: 0 } : { animationDelay: "120ms" }}
          />
        </div>
      </div>
    </div>
  );

  const body = (
    <>
      <p className="eyebrow rise flex items-center gap-2" style={{ animationDelay: "0ms" }}>
        <span>
          {weekday ? (
            <>
              <span className="text-ink">{weekday}</span> · {he.sections.spark}
            </>
          ) : (
            <span className="text-ink">{he.sections.spark}</span>
          )}
          {lesson && !off ? <> · <span>{lesson.label}</span></> : null}
        </span>
        {done && <DoneMark />}
      </p>
      {object}
      {off ? (
        <h2 className="text-[52px] leading-[1.02] font-extrabold tracking-[-0.02em] text-mute">{he.common.unavailableToday}</h2>
      ) : (
        <>
          {/* Hebrew display: Noto Sans Hebrew at 800, a touch larger than Geist's 700 was (Hebrew has no
              capitals, so the same size reads smaller), tracked only slightly in (negative tracking tuned for
              Latin crowds Hebrew), at 0.98 so a tall ל never touches the line above. On a short phone the
              size also follows the height (8.6svh), so the object keeps its room above three lines. */}
          <h2 dir={dirOf(statement(lesson.title))} className="text-[clamp(46px,min(18.4vw,8.6svh),74px)] leading-[0.98] font-extrabold tracking-[-0.022em] text-balance lg:text-[clamp(70px,7vw,96px)]">
            <WordLight text={statement(lesson.title)} delay={260} step={70} />
          </h2>
          {meta && (
            <p className="rise mt-4 font-mono text-[13px] tracking-tight text-mute" style={{ animationDelay: "620ms" }}>
              {meta}
            </p>
          )}
        </>
      )}
    </>
  );

  if (off) {
    return (
      <section className={`relative flex flex-col pt-1 ${grow ? "flex-1" : ""}`} style={accentStyle("var(--color-spark)")}>
        {body}
      </section>
    );
  }
  return (
    <Link
      href={href}
      onClick={(e) => beginLaunch(objectRef.current, drawing, "var(--color-spark)", e)}
      className={`relative flex flex-col rounded-3xl pt-1 outline-offset-4 ${grow ? "flex-1" : ""}`}
      style={accentStyle("var(--color-spark)")}
    >
      {body}
    </Link>
  );
}
