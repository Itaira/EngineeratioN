"use client";

import Link from "next/link";
import { useMemo } from "react";
import { he } from "@/i18n/he";
import type { Lesson } from "@/lib/content/schema";
import { IconPlay } from "../keynote/icons";
import { beginLaunch } from "../keynote/launch";
import { sectionDrawing } from "../keynote/objects";

/**
 * The sticky "Start · 4 min" pill (Apple's floating buy pill). On a phone it sits last in Today and is
 * `position: sticky` to the bottom, so it rides just above the tab bar the whole way down. On a wide
 * screen it is pinned under the launch column instead (on the right: the launch column is the start side). In the lesson the same pill becomes the
 * progress bar, then Next, then Done. Tapping it launches the Spark object into the first card.
 */
export function StartPill({ href, lesson, done }: { href: string; lesson: Lesson; done: boolean }) {
  const drawing = useMemo(() => sectionDrawing("spark", lesson), [lesson]);
  return (
    <div className="pointer-events-none sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-20 mt-4 flex justify-center lg:fixed lg:bottom-9 lg:start-[max(3rem,calc((100vw-1180px)/2+3rem))] lg:mt-0 lg:justify-start">
      <Link
        href={href}
        onClick={(e) => beginLaunch(document.querySelector("[data-spark-object]"), drawing, "var(--color-spark)", e)}
        className="press rise pointer-events-auto relative inline-flex h-[54px] items-center gap-2.5 rounded-full bg-ink ps-5 pe-6 text-[16px] font-semibold tracking-[-0.01em] text-black shadow-[0_10px_40px_-8px_rgb(255_214_10/0.45),0_0_0_1px_rgb(255_255_255/0.2)] hover:bg-white"
        style={{ animationDelay: "700ms" }}
      >
        <IconPlay />
        {done ? he.today.replay : he.today.start}
        <span aria-hidden="true" className="text-black/35">
          ·
        </span>
        <span className="font-mono text-[14px] tracking-tight">{he.common.minutes(lesson.minutes)}</span>
      </Link>
    </div>
  );
}
