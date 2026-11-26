import type { Metadata } from "next";
import { he } from "@/i18n/he";
import { ScreenTop } from "@/components/keynote/stage";
import { longDay } from "@/components/keynote/words";
import { notFound } from "next/navigation";
import { DropTiles } from "@/components/TodayView";
import type { SectionId } from "@/lib/content/schema";
import { getDrop } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString, shortDay } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: he.title(he.archive.pastDrop) };

/** `/archive/<date>`: one past day's drop as Today's tiles, without the streak or the generate controls. */
export default async function ArchiveDayPage({ params }: PageProps<"/archive/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const store = getStore();
  const [drop, progress] = await Promise.all([getDrop(store, date), getProgress(store)]);
  if (!drop) notFound();
  const done = (section: SectionId) => Boolean(progress.completed[`${date}:${section}`]);

  return (
    <div>
      <header className="mb-6 lg:mb-10">
        <ScreenTop back={{ href: "/archive", label: he.archive.backToList }}>
          <span className="text-ink">{he.archive.pastDrop}</span> · {longDay(date)}
        </ScreenTop>
        <h1 className="sr-only">{shortDay(date)}</h1>
      </header>
      {/* The date is in the eyebrow above, so the Spark's own eyebrow leaves the weekday out. */}
      <DropTiles drop={drop} done={done} showDay={false} />
    </div>
  );
}
