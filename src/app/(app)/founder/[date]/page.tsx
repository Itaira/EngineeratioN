import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { submitFounderAnswer } from "@/app/actions/founder";
import { Bidi } from "@/components/cards/Bidi";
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
export const metadata: Metadata = { title: "Founder · Engineeration" };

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
  const back = { href: "/", label: "Back to Today" };

  if (item.kind === "teardown") {
    return (
      <div style={accentStyle(SECTIONS.founder.accent)} className="lg:max-w-[760px]">
        <ScreenTop back={back}>
          <span className="text-ink">Founder</span> · Company teardown
        </ScreenTop>
        <section className="relative">
          <div aria-hidden="true" className="relative -ml-8 mt-2 h-[150px] w-[260px] lg:h-[200px] lg:w-[340px]">
            <span className="glow-pool breathe inset-x-[22%] inset-y-[18%] opacity-90" />
            <Luminous drawing={sectionDrawing("founder")} className="size-full" litClassName="power-on" />
          </div>
          <h1 dir="auto" className="mt-2 text-[clamp(50px,15vw,66px)] leading-[0.94] font-bold tracking-[-0.05em] text-balance lg:text-[88px]">
            <Stated text={item.company} />
          </h1>
          <p dir="auto" className="mt-5 max-w-[24ch] text-[22px] leading-[1.25] tracking-[-0.02em] text-mute">
            The teardown, in {item.lesson.cards.length} cards: <span className="text-ink"><Bidi text={item.lesson.title} /></span>
          </p>
          <Link href={`/lesson/${date}/founder`} className={`${PILL_INK} mt-8`}>
            <IconPlay />
            Start the teardown
          </Link>
        </section>
      </div>
    );
  }

  const progress = await getProgress(store);
  return (
    <div>
      <ScreenTop back={back}>
        <span className="text-ink">Founder</span> · Today&apos;s problem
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
