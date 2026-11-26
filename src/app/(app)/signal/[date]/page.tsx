import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { completeLessonAction } from "@/app/actions/lessons";
import { CompleteOnOpen } from "@/components/CompleteOnOpen";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { ScreenTop } from "@/components/keynote/stage";
import { countWord, longDay } from "@/components/keynote/words";
import { StoryCard } from "@/components/StoryCard";
import { SECTIONS, accentStyle } from "@/components/sections";
import { getDrop } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { isDateString } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Signal · Engineeration" };

/**
 * `/signal/<date>`: that day's stories as headlines on a stage, under the radio object in ice-cyan
 * light. Opening it in the browser completes the Signal section.
 */
export default async function SignalPage({ params }: PageProps<"/signal/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const drop = await getDrop(getStore(), date);
  if (!drop || drop.signal.status !== "ok") notFound();
  const { stories } = drop.signal.data;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-x-24" style={accentStyle(SECTIONS.signal.accent)}>
      <CompleteOnOpen complete={completeLessonAction.bind(null, date, "signal")} />
      <header className="relative lg:sticky lg:top-10">
        <ScreenTop back={{ href: "/", label: "Back to Today" }}>
          <span className="text-ink">Signal</span> · {longDay(date)}
        </ScreenTop>
        <div aria-hidden="true" className="relative -ml-4 mt-2 h-[170px] w-[210px] lg:h-[240px] lg:w-[290px]">
          <span className="glow-pool breathe inset-[18%] opacity-80" />
          <Luminous drawing={sectionDrawing("signal")} className="size-full" litClassName="power-on" />
        </div>
        <h1 className="mt-1 text-[34px] leading-[1.02] font-bold tracking-[-0.04em] text-balance lg:text-[40px]">What moved in tech</h1>
        <p className="mt-3 max-w-[30ch] text-[17px] leading-snug tracking-[-0.01em] text-mute">
          <span className="text-ink">{countWord(stories.length, "story", "stories")} today,</span> and why each one matters to you.
        </p>
      </header>
      <div className="mt-10 lg:mt-0 lg:pt-4">
        {stories.map((story, i) => (
          <StoryCard key={story.url} story={story} index={i} />
        ))}
      </div>
    </div>
  );
}
