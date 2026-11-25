"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { SECTIONS, accentStyle, type SectionKey } from "./sections";

const MotionLink = motion.create(Link);

type SectionTileProps = {
  section: SectionKey;
  /** Where the tile goes. `null` when the section failed today: the tile says so and is not a link. */
  href: string | null;
  /** The hero tile (Spark) is full width and taller; grid tiles fill half a row. */
  hero?: boolean;
  /** Small line next to the section name (hero) or above the title (grid). */
  kicker?: string;
  title?: string;
  /** Small line under the title. */
  meta?: ReactNode;
  done?: boolean;
  /** Position in the entrance stagger. */
  index?: number;
};

function DoneCheck() {
  return (
    <span role="img" aria-label="Done" className="accent-solid grid size-7 shrink-0 place-items-center rounded-full">
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function PlayButton() {
  return (
    <span aria-hidden="true" className="accent-solid grid size-14 shrink-0 place-items-center rounded-full">
      <svg viewBox="0 0 24 24" className="ml-1 size-6">
        <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
      </svg>
    </span>
  );
}

/** A sine wave drawn twice as wide as the tile so it can drift left forever; it fades out before the meta text. */
function Wave() {
  const d = Array.from({ length: 161 }, (_, i) => {
    const x = i * 5;
    const y = 30 + 18 * Math.sin((i / 160) * Math.PI * 8);
    return `${i === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`;
  }).join(" ");
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-16 overflow-hidden opacity-40 [mask-image:linear-gradient(to_right,transparent_30%,black_80%)]">
      <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="wave-drift h-full w-[200%]">
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      </svg>
    </div>
  );
}

export function SectionTile({ section, href, hero = false, kicker, title, meta, done = false, index = 0 }: SectionTileProps) {
  const s = SECTIONS[section];
  const off = href === null;

  const badge = (
    <span
      aria-hidden="true"
      className={`accent-badge grid shrink-0 place-items-center ${hero ? "size-11 rounded-2xl text-2xl" : "size-12 rounded-2xl text-[26px]"}`}
    >
      {s.emoji}
    </span>
  );
  const name = <span className="accent-text text-[11px] font-bold uppercase tracking-[0.16em]">{s.name}</span>;

  const body = hero ? (
    <>
      <div className="flex items-center gap-3">
        {badge}
        <p className="min-w-0 flex-1 truncate text-[11px] leading-none">
          {name}
          {kicker && !off && (
            <>
              <span className="text-ink/40"> · </span>
              <span className="font-semibold uppercase tracking-[0.12em] text-ink/70">{kicker}</span>
            </>
          )}
        </p>
        {done && <DoneCheck />}
      </div>
      <h2 className="mt-5 font-display text-[28px] leading-[1.1] font-bold tracking-tight text-balance">
        {off ? "Unavailable today" : title}
      </h2>
      <div className="mt-auto flex items-end justify-between gap-4 pt-6">
        <p className="text-sm font-medium text-ink/70">{off ? null : meta}</p>
        {!off && <PlayButton />}
      </div>
      {!off && <Wave />}
    </>
  ) : (
    <>
      <div className="flex items-start justify-between">
        {badge}
        {done && <DoneCheck />}
      </div>
      <p className="mt-3 leading-none">{name}</p>
      {off ? (
        <p className="mt-2 font-display text-lg leading-snug font-bold text-ink/70">Unavailable today</p>
      ) : (
        <>
          {kicker && <p className="mt-2 text-xs font-medium text-ink/60">{kicker}</p>}
          <p className={`font-display text-lg leading-snug font-bold line-clamp-3 ${kicker ? "mt-0.5" : "mt-2"}`}>{title}</p>
          {meta && <div className="mt-auto pt-3">{meta}</div>}
        </>
      )}
    </>
  );

  const className = `tile rise flex flex-col ${hero ? "min-h-[236px] p-5" : "min-h-[184px] p-4"} ${off ? "tile-off" : ""}`;
  // The entrance is CSS (.rise in globals.css) so tiles show even before or without hydration;
  // motion handles the press and hover feedback.
  const style = { ...accentStyle(s.accent), animationDelay: `${index * 60}ms` };

  if (off) {
    return (
      <div className={className} style={style}>
        {body}
      </div>
    );
  }
  return (
    <MotionLink
      href={href}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -2 }}
      className={`${className} outline-offset-4`}
      style={style}
    >
      {body}
    </MotionLink>
  );
}
