import type { Metadata } from "next";
import Link from "next/link";
import { accentStyle } from "@/components/sections";
import { listDrops } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { israelDate, shortDay } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Past drops · Engineeration" };

function Line({ emoji, accent, title }: { emoji: string; accent: string; title: string | null }) {
  return (
    <p className="flex min-w-0 items-center gap-2" style={accentStyle(accent)}>
      <span aria-hidden="true" className="accent-badge grid size-6 shrink-0 place-items-center rounded-lg text-xs">
        {emoji}
      </span>
      <span className={`truncate ${title ? "" : "text-ink/40 italic"}`}>{title ?? "Unavailable"}</span>
    </p>
  );
}

type Row = Awaited<ReturnType<typeof listDrops>>[number];

function ArchiveRow({ drop, today }: { drop: Row; today: string }) {
  const [weekday, day, month] = shortDay(drop.date).split(" ");
  return (
    <Link
      href={`/lesson/${drop.date}/spark`}
      className="tile flex items-center gap-4 p-4 transition-transform active:scale-[0.98] motion-reduce:transition-none"
      style={accentStyle("var(--color-spark)")}
    >
      <div className="flex w-12 shrink-0 flex-col items-center leading-none">
        <span className="text-[11px] font-semibold tracking-[0.12em] text-ink/50 uppercase">
          {drop.date === today ? "Today" : weekday}
        </span>
        <span className="mt-1 font-display text-2xl font-bold">{day}</span>
        <span className="mt-0.5 text-[11px] text-ink/50">{month}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-semibold">
        <Line emoji="⚡" accent="var(--color-spark)" title={drop.sparkTitle} />
        <Line emoji="🌍" accent="var(--color-wider)" title={drop.widerTitle} />
      </div>
    </Link>
  );
}

/** Every stored drop, newest first; each row opens that day's Spark lesson. */
export default async function ArchivePage() {
  const drops = await listDrops(getStore());
  const today = israelDate();

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to Today"
          className="grid size-11 place-items-center rounded-full bg-white/5 text-ink/70 transition-colors hover:bg-white/10 hover:text-ink active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="font-display text-[32px] leading-none font-bold tracking-tight">Past drops</h1>
      </header>

      {drops.length === 0 ? (
        <div className="tile flex flex-col items-center gap-3 px-6 py-12 text-center" style={accentStyle("var(--color-wider)")}>
          <span aria-hidden="true" className="accent-badge grid size-16 place-items-center rounded-3xl text-3xl">
            🗂️
          </span>
          <p className="font-display text-xl font-bold">No drops yet</p>
          <p className="text-sm text-ink/60">Every morning&apos;s drop lands here, so you can always go back.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {drops.map((d) => (
            <li key={d.date}>
              <ArchiveRow drop={d} today={today} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
