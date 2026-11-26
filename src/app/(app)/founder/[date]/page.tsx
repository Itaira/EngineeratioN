import type { Metadata } from "next";
import { he } from "@/i18n/he";
import Link from "next/link";
import { notFound } from "next/navigation";
import { submitFounderAnswer } from "@/app/actions/founder";
import { Bidi, dirOf } from "@/components/cards/Bidi";
import { FounderProblem } from "@/components/FounderProblem";
import { IconPlay } from "@/components/keynote/icons";
import { Luminous } from "@/components/keynote/Luminous";
import { sectionDrawing } from "@/components/keynote/objects";
import { PILL_INK, ScreenTop, Stated } from "@/components/keynote/stage";
import { SECTIONS, accentStyle } from "@/components/sections";
import { getDrop } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: he.title(he.sections.founder) };

/**
 * `/founder/<date>`, in ember light: a company teardown (a launch slide that opens the lesson player)
 * or a problem to solve (a text box that returns pushback). The problem completes the section when
 * he submits, not when the page opens.
 */
export default async function FounderPage({ params }: PageProps<"/founder/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const store = getStore();
  const drop = await getDrop(store, date);
  if (!drop || drop.founder.status !== "ok") notFound();
  const item = drop.founder.data;
  const back = { href: "/", label: he.common.backToToday };

  if (item.kind === "teardown") {
    return (
      <div style={accentStyle(SECTIONS.founder.accent)} className="lg:max-w-[760px]">
        <ScreenTop back={back}>
          <span className="text-ink">{he.sections.founder}</span> · {he.founder.teardown}
        </ScreenTop>
        <section className="relative">
          <div aria-hidden="true" className="relative -ms-8 mt-2 h-[150px] w-[260px] lg:h-[200px] lg:w-[340px]">
            <span className="glow-pool breathe inset-x-[22%] inset-y-[18%] opacity-90" />
            <Luminous drawing={sectionDrawing("founder")} className="size-full" litClassName="power-on" />
          </div>
          {/* A company name is usually Latin: set left to right, but still anchored at the right, where the screen starts. */}
          <h1 dir={dirOf(item.company)} className="mt-2 text-right text-[clamp(50px,15vw,66px)] leading-[1.0] font-extrabold tracking-[-0.022em] text-balance lg:text-[88px]">
            <Stated text={item.company} />
          </h1>
          <p className="mt-5 max-w-[24ch] text-[22px] leading-[1.3] text-mute">
            {he.founder.teardownIn(item.lesson.cards.length)} <span dir={dirOf(item.lesson.title)} className="text-ink"><Bidi text={item.lesson.title} /></span>
          </p>
          <Link href={`/lesson/${date}/founder`} className={`${PILL_INK} mt-8`}>
            <IconPlay />
            {he.founder.startTeardown}
          </Link>
        </section>
      </div>
    );
  }

  const progress = await getProgress(store);
  return (
    <div>
      <ScreenTop back={back}>
        <span className="text-ink">{he.sections.founder}</span> · {he.founder.problem}
      </ScreenTop>
      <FounderProblem
        title={item.title}
        scenario={item.scenario}
        question={item.question}
        answered={Boolean(progress.completed[`${date}:founder`])}
        submit={submitFounderAnswer.bind(null, date)}
      />
    </div>
  );
}
