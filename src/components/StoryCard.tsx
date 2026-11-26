"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import type { Story } from "@/lib/content/schema";
import { Bidi } from "./cards/Bidi";
import { IconExternal } from "./keynote/icons";
import { Stated } from "./keynote/stage";
import { useScrollLight } from "./keynote/useScrollLight";

const isWebUrl = (u: string) => /^https?:\/\//i.test(u);

/**
 * One story as a slide on the stage, not a box: its number in ice-cyan light, the tag and source
 * small, the headline large with its full stop, then what happened (white) and why it matters (grey)
 * as one two-tone sentence. It is lit from darkness as it scrolls up the screen.
 */
export function StoryCard({ story, index }: { story: Story; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const { lit, pool } = useScrollLight(ref, { floor: 0.28, fullAt: 0.62 });

  return (
    <article ref={ref} className="relative py-11 first:pt-2 lg:py-14">
      <motion.span aria-hidden="true" className="glow-pool -top-2 -left-10 h-28 w-44 opacity-60 lg:-left-16" style={{ opacity: pool }} />
      <motion.div className="relative" style={{ opacity: lit }}>
        <div className="flex items-baseline gap-3">
          <span aria-hidden="true" className="font-mono text-[13px] tracking-tight text-signal [text-shadow:0_0_12px_var(--color-signal)]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className="text-[13px] leading-none text-mute">
            <span className="text-ink">{story.tag}</span>
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, from </span>
            <span>{story.source}</span>
          </p>
        </div>
        <h2 dir="auto" className="mt-4 text-[clamp(29px,8.2vw,40px)] leading-[1.02] font-bold tracking-[-0.042em] text-balance">
          <Stated text={story.title} />
        </h2>
        <p dir="auto" className="mt-4 max-w-[34ch] text-[18px] leading-[1.42] tracking-[-0.01em] lg:text-[19px]">
          <span className="text-ink">
            <Bidi text={story.what} />
          </span>{" "}
          <span className="text-mute">
            <Bidi text={story.why} />
          </span>
        </p>
        {isWebUrl(story.url) && (
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            className="press group -ml-1 mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-1 font-mono text-[12px] tracking-tight text-mute transition-colors hover:text-ink"
          >
            <span>Read at {story.source}</span>
            <IconExternal className="size-4 text-signal transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        )}
      </motion.div>
    </article>
  );
}
