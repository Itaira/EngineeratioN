import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DropTiles } from "@/components/TodayView";
import type { SectionId } from "@/lib/content/schema";
import { getDrop } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString, shortDay } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Past drop · Engineeration" };

/** `/archive/<date>`: one past day's drop as Today's tiles, without the streak or the generate controls. */
export default async function ArchiveDayPage({ params }: PageProps<"/archive/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const store = getStore();
  const [drop, progress] = await Promise.all([getDrop(store, date), getProgress(store)]);
  if (!drop) notFound();
  const done = (section: SectionId) => Boolean(progress.completed[`${date}:${section}`]);

  return (
    <div className="flex flex-col gap-3">
      <header className="mb-2 flex items-center gap-3">
        <Link
          href="/archive"
          aria-label="Back to past drops"
          className="grid size-11 place-items-center rounded-full bg-white/5 text-ink/70 transition-colors hover:bg-white/10 hover:text-ink active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-ink/50 uppercase">Past drop</p>
          <h1 className="font-display text-[32px] leading-none font-bold tracking-tight">{shortDay(date)}</h1>
        </div>
      </header>
      <DropTiles drop={drop} done={done} />
    </div>
  );
}
