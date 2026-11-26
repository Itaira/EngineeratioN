import type { Metadata } from "next";
import { he } from "@/i18n/he";
import Link from "next/link";
import { dirOf } from "@/components/cards/Bidi";
import { IconArrowRight } from "@/components/keynote/icons";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { ScreenTop } from "@/components/keynote/stage";
import { accentStyle } from "@/components/sections";
import { listDrops } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { dayParts, israelDate } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: he.title(he.archive.screen) };

type Row = Awaited<ReturnType<typeof listDrops>>[number];

/** A section's title on one row, after a point of its light; a section that failed is quiet and says so. */
function Line({ accent, title, lead }: { accent: string; title: string | null; lead: boolean }) {
  return (
    <span className="flex min-w-0 items-baseline gap-3" style={accentStyle(accent)}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 -translate-y-[0.2em] rounded-full ${title ? "bg-[var(--accent)] shadow-[0_0_8px_1px_var(--accent)]" : "bg-dim"}`} />
      <span
        dir={title ? dirOf(title) : undefined}
        className={`min-w-0 ${lead ? "text-[clamp(21px,5.9vw,25px)] leading-[1.18] font-bold tracking-[-0.01em]" : "text-[16px] leading-snug"} ${title ? (lead ? "text-ink" : "text-mute") : "text-mute"}`}
      >
        {title ?? he.common.unavailable}
      </span>
    </span>
  );
}

/** One past morning as a dated statement: the day at the start (right), its Spark set large, its Wider World under it. */
function ArchiveRow({ drop, today }: { drop: Row; today: string }) {
  const { weekday, day, month } = dayParts(drop.date);
  return (
    <Link href={`/archive/${drop.date}`} className="press group grid grid-cols-[52px_minmax(0,1fr)_auto] items-start gap-4 py-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]">
      <span className="flex flex-col leading-none">
        <span className="text-[12px] text-mute">{drop.date === today ? he.archive.today : weekday}</span>
        <span className="mt-1.5 font-mono text-[28px] font-medium tracking-tight text-ink">{day}</span>
        <span className="mt-1 text-[12px] text-mute">{month}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-2 pt-0.5">
        <Line accent="var(--color-spark)" title={drop.sparkTitle} lead />
        <Line accent="var(--color-wider)" title={drop.widerTitle} lead={false} />
      </span>
      <IconArrowRight className="mt-1 size-[18px] text-mute transition-transform group-hover:-translate-x-0.5" />
    </Link>
  );
}

/** Every stored drop, newest first; each row opens that day (`/archive/<date>`). */
export default async function ArchivePage() {
  const drops = await listDrops(getStore());
  const today = israelDate();

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-x-24" style={accentStyle("var(--color-spark)")}>
      <header className="lg:sticky lg:top-10">
        <ScreenTop back={{ href: "/", label: he.common.backToToday }}>
          <span className="text-ink">{he.archive.eyebrow}</span>
        </ScreenTop>
        <h1 className="mt-5 text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] lg:text-[42px]">{he.archive.screen}</h1>
        <p className="mt-3 max-w-[30ch] text-[17px] leading-snug text-mute">
          {drops.length > 0 ? (
            <>
              <span className="text-ink">{he.archive.mornings(drops.length)}</span> {he.archive.stillHere}
            </>
          ) : (
            he.archive.emptyLead
          )}
        </p>
      </header>

      {drops.length === 0 ? (
        <div className="mt-10 lg:mt-0">
          <div aria-hidden="true" className="relative -ms-4 h-[120px] w-[260px]">
            <Luminous drawing={sectionDrawing("spark")} className="size-full" litStyle={{ opacity: 0 }} />
          </div>
          <p className="mt-4 text-[27px] leading-tight font-bold">{he.archive.empty}</p>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col lg:mt-0">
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
