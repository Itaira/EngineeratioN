import Link from "next/link";
import { notFound } from "next/navigation";
import { completeLessonAction } from "@/app/actions/lessons";
import { CompleteOnOpen } from "@/components/CompleteOnOpen";
import { StoryCard } from "@/components/StoryCard";
import { SECTIONS, accentStyle } from "@/components/sections";
import { getDrop } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { isDateString, shortDay } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";

/** `/signal/<date>`: that day's news stories. Opening it in the browser completes the Signal section. */
export default async function SignalPage({ params }: PageProps<"/signal/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const drop = await getDrop(getStore(), date);
  if (!drop || drop.signal.status !== "ok") notFound();

  return (
    <div className="flex flex-col gap-3" style={accentStyle(SECTIONS.signal.accent)}>
      <CompleteOnOpen complete={completeLessonAction.bind(null, date, "signal")} />
      <header className="mb-2 flex items-center gap-2">
        <Link href="/" aria-label="Back to Today" className="press -ml-2 grid size-11 place-items-center rounded-full text-ink/70 hover:bg-white/5 hover:text-ink">
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <div>
          <p className="accent-text text-xs font-bold tracking-[0.2em] uppercase">
            <span aria-hidden="true">{SECTIONS.signal.emoji} </span>
            {SECTIONS.signal.name}
          </p>
          <h1 className="font-display text-[28px] leading-none font-bold tracking-tight">{shortDay(date)}</h1>
        </div>
      </header>
      {drop.signal.data.stories.map((story, i) => (
        <StoryCard key={story.url} story={story} index={i} />
      ))}
    </div>
  );
}
