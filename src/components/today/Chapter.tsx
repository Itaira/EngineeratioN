"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { he } from "@/i18n/he";
import { Luminous } from "../keynote/Luminous";
import { useScrollLight } from "../keynote/useScrollLight";
import { sectionDrawing } from "../keynote/objects";
import { SECTIONS, accentStyle, type SectionKey } from "../sections";
import { DoneMark } from "./DoneMark";

type ChapterProps = {
  section: Exclude<SectionKey, "spark">;
  /** `null` when the section failed today: it says so and is not a link. */
  href: string | null;
  /** The small grey line after the section name. */
  eyebrow?: ReactNode;
  /** The statement: a ReactNode so a quiet lead-in ("Today's problem:") can sit in grey before it. */
  title?: ReactNode;
  meta?: ReactNode;
  done?: boolean;
  /** Puts the object on the start side (right), so neighbouring chapters do not repeat one layout. */
  flip?: boolean;
  /** The statement's direction (`dirOf` its text); left out, it inherits the page's right to left. */
  dir?: "rtl" | "ltr";
};

/**
 * One of Today's four short chapters: the section's object, lit from darkness as it scrolls in (the
 * lit layer's opacity follows scroll position), over a pool of the section's light, and a statement
 * anchored bottom-right (the start of a Hebrew line). Borderless: chapters are separated by darkness, not boxes. The whole chapter
 * is the link.
 */
export function Chapter({ section, href, eyebrow, title, meta, done = false, flip = false, dir }: ChapterProps) {
  const s = SECTIONS[section];
  const ref = useRef<HTMLDivElement>(null);
  const { lit, pool, dim } = useScrollLight(ref);
  const off = href === null;

  const body = (
    <div ref={ref} className="relative flex min-h-[200px] flex-col justify-end py-7 lg:min-h-[168px] lg:py-5">
      <div aria-hidden="true" className={`pointer-events-none absolute top-1 size-[150px] ${flip ? "-start-6" : "-end-3"}`}>
        {!off && <motion.div className="glow-pool inset-[16%]" style={{ opacity: pool }} />}
        <Luminous drawing={sectionDrawing(section)} className="size-full" lit={off ? undefined : lit} dim={off ? undefined : dim} litStyle={off ? { opacity: 0 } : undefined} />
      </div>
      <div className={`relative z-10 min-w-0 ${flip ? "ps-[37%]" : "pe-[22%]"}`}>
        <p className="eyebrow flex items-center gap-2">
          <span>
            <span className="text-ink">{s.name}</span>
            {eyebrow && !off ? <> · {eyebrow}</> : null}
          </span>
          {done && <DoneMark />}
        </p>
        {off ? (
          <p className="mt-2 text-[26px] leading-[1.12] font-bold tracking-[-0.01em] text-mute">{he.common.unavailableToday}</p>
        ) : (
          <>
            <h3 dir={dir} className="mt-2 text-[27px] leading-[1.12] font-bold tracking-[-0.012em] text-balance">
              {title}
            </h3>
            {meta && <div className="mt-2.5">{meta}</div>}
          </>
        )}
      </div>
    </div>
  );

  if (off) {
    return (
      <div className="relative" style={accentStyle(s.accent)}>
        {body}
      </div>
    );
  }
  return (
    <Link href={href} className="press relative block rounded-3xl outline-offset-2" style={accentStyle(s.accent)}>
      {body}
    </Link>
  );
}
