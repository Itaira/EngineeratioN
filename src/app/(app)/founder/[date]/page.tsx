import Link from "next/link";
import { notFound } from "next/navigation";
import { submitFounderAnswer } from "@/app/actions/founder";
import { Bidi } from "@/components/cards/Bidi";
import { FounderProblem } from "@/components/FounderProblem";
import { SECTIONS, accentStyle } from "@/components/sections";
import { getDrop } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";

function Back() {
  return (
    <Link href="/" aria-label="Back to Today" className="press -ml-2 mb-1 grid size-11 place-items-center rounded-full text-ink/70 hover:bg-white/5 hover:text-ink">
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </Link>
  );
}

/**
 * `/founder/<date>`: a company teardown (links to the lesson player) or a problem to solve (a text box
 * that returns pushback). The problem completes the section when he submits, not when the page opens.
 */
export default async function FounderPage({ params }: PageProps<"/founder/[date]">) {
  const { date } = await params;
  if (!isDateString(date)) notFound();
  const store = getStore();
  const drop = await getDrop(store, date);
  if (!drop || drop.founder.status !== "ok") notFound();
  const item = drop.founder.data;

  if (item.kind === "teardown") {
    return (
      <div style={accentStyle(SECTIONS.founder.accent)}>
        <Back />
        <section className="tile p-5">
          <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">
            <span aria-hidden="true">{SECTIONS.founder.emoji} </span>Company teardown
          </p>
          <h1 dir="auto" className="mt-1 font-display text-[32px] leading-tight font-bold tracking-tight">
            <Bidi text={item.company} />
          </h1>
          <p dir="auto" className="mt-2 text-[16px] leading-snug text-ink/80">
            <Bidi text={item.lesson.title} />
          </p>
          <Link href={`/lesson/${date}/founder`} className="press accent-solid mt-5 flex min-h-13 items-center justify-center rounded-full font-display text-[16px] font-bold">
            Start the teardown
          </Link>
        </section>
      </div>
    );
  }

  const progress = await getProgress(store);
  return (
    <div>
      <Back />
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
