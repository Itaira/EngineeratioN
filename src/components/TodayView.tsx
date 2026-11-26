import Link from "next/link";
import type { GenerateResult } from "@/app/actions/drop";
import type { Drop, SectionId } from "@/lib/content/schema";
import { todaysPageUrls } from "@/lib/pwa/client";
import { currentStreak } from "@/lib/progress/streak";
import type { Streak } from "@/lib/progress/types";
import { shortDay } from "@/lib/time";
import { GenerateNowButton } from "./GenerateNowButton";
import { InstallHint } from "./InstallHint";
import { SectionTile } from "./SectionTile";
import { StreakBadge } from "./StreakBadge";
import { WarmTodaysPages } from "./WarmTodaysPages";
import { accentStyle } from "./sections";

type TodayViewProps = {
  /** The latest stored drop (today's, or an older one while today's is missing), or null. */
  drop: Drop | null;
  today: string;
  streak: Streak;
  /** Progress keys `${date}:${section}` of finished sections. */
  completed: string[];
  /** The "Generate now" Server Action, passed in so this view imports nothing from the server. */
  generate: () => Promise<GenerateResult>;
  /** The newest earlier Spark lesson, offered while today's Spark failed; null when there is none. */
  meanwhile?: { date: string; title: string } | null;
};

const BUILT_SECTIONS = ["spark", "wider", "signal", "founder"] as const;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function GearLink() {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      className="grid size-11 place-items-center rounded-full bg-white/5 text-ink/70 transition-colors hover:bg-white/10 hover:text-ink active:scale-95"
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3.2" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5"
        />
        <circle cx="12" cy="12" r="6.6" />
      </svg>
    </Link>
  );
}

function NotReady({ drop, generate }: { drop: Drop | null; generate: TodayViewProps["generate"] }) {
  return (
    <section className="tile p-5" style={accentStyle("var(--color-spark)")}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="accent-badge grid size-11 place-items-center rounded-2xl text-2xl">
          🛰️
        </span>
        <h2 className="font-display text-xl leading-tight font-bold">Today&apos;s drop isn&apos;t ready yet</h2>
      </div>
      <p className="mt-3 text-sm text-ink/70">
        {drop
          ? "Your latest drop is below. Or build today's right now."
          : "Build it right now and it lands here in a minute or two."}
      </p>
      <div className="mt-4">
        <GenerateNowButton generate={generate} />
      </div>
    </section>
  );
}

/** Today's drop exists but a section failed: retry the same locked build, and offer an earlier lesson if Spark is out. */
function Repair({
  generate,
  meanwhile,
}: {
  generate: TodayViewProps["generate"];
  meanwhile: { date: string; title: string } | null;
}) {
  return (
    <section className="tile p-4" style={accentStyle("var(--color-spark)")}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="accent-badge grid size-9 place-items-center rounded-xl text-lg">
          🛠️
        </span>
        <h2 className="font-display text-base leading-tight font-bold">Some of today&apos;s drop didn&apos;t build</h2>
      </div>
      <div className="mt-3">
        <GenerateNowButton generate={generate} label="Try again" />
      </div>
      {meanwhile && (
        <Link
          href={`/lesson/${meanwhile.date}/spark`}
          className="press mt-1 flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-white/[0.05] px-4 text-sm font-semibold ring-1 ring-white/10 transition-colors hover:bg-white/[0.08]"
        >
          <span>
            <span className="accent-text">Meanwhile:</span> {meanwhile.title}
          </span>
          <span aria-hidden="true" className="text-ink/50">
            →
          </span>
        </Link>
      )}
    </section>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return <p className="chip inline-block rounded-full px-2.5 py-1 text-xs font-semibold">{tags.join(" · ")}</p>;
}

/** The section tiles of one drop (Today, and a past day in the archive). */
export function DropTiles({ drop, done }: { drop: Drop; done: (s: SectionId) => boolean }) {
  const { date, spark, wider, signal, founder, quest } = drop;
  const tags = signal.status === "ok" ? [...new Set(signal.data.stories.map((s) => s.tag))].slice(0, 3) : [];
  const founderLine =
    founder.status !== "ok"
      ? null
      : founder.data.kind === "teardown"
        ? { kicker: "Company teardown:", title: founder.data.company }
        : { kicker: "Today's problem:", title: founder.data.title };

  return (
    <>
      <SectionTile
        hero
        index={0}
        section="spark"
        href={spark.status === "ok" ? `/lesson/${date}/spark` : null}
        kicker={spark.status === "ok" ? spark.data.label : undefined}
        title={spark.status === "ok" ? spark.data.title : undefined}
        meta={spark.status === "ok" ? `${spark.data.minutes} min · ${count(spark.data.cards.length, "card", "cards")}` : undefined}
        done={done("spark")}
      />
      <div className="grid grid-cols-2 gap-3">
        <SectionTile
          index={1}
          section="wider"
          href={wider.status === "ok" ? `/lesson/${date}/wider` : null}
          kicker={wider.status === "ok" ? wider.data.label : undefined}
          title={wider.status === "ok" ? wider.data.title : undefined}
          done={done("wider")}
        />
        <SectionTile
          index={2}
          section="signal"
          href={signal.status === "ok" ? `/signal/${date}` : null}
          title={signal.status === "ok" ? count(signal.data.stories.length, "story", "stories") : undefined}
          meta={tags.length > 0 ? <Tags tags={tags} /> : undefined}
          done={done("signal")}
        />
        <SectionTile
          index={3}
          section="founder"
          href={founderLine ? `/founder/${date}` : null}
          kicker={founderLine?.kicker}
          title={founderLine?.title}
          done={done("founder")}
        />
        <SectionTile
          index={4}
          section="levelup"
          href="/quests"
          kicker={quest ? "This week's quest" : undefined}
          title={quest ? quest.title : "Your quests"}
        />
      </div>
    </>
  );
}

/** The Today screen. Presentational: the page reads the store and passes everything in. */
export function TodayView({ drop, today, streak, completed, generate, meanwhile = null }: TodayViewProps) {
  const fresh = drop !== null && drop.date === today;
  const someFailed = fresh && BUILT_SECTIONS.some((s) => drop[s].status === "failed");
  const finished = new Set(completed);
  const done = (section: SectionId) => drop !== null && finished.has(`${drop.date}:${section}`);

  return (
    <div className="flex flex-col gap-3">
      <header className="mb-3 flex items-center justify-between gap-3">
        <StreakBadge days={currentStreak(streak, today)} />
        <GearLink />
      </header>
      <InstallHint />
      <div className="mb-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink/50 uppercase">Today</p>
        <h1 className="font-display text-[40px] leading-none font-bold tracking-tight">{shortDay(today)}</h1>
      </div>

      {!fresh && <NotReady drop={drop} generate={generate} />}
      {someFailed && drop && <Repair generate={generate} meanwhile={drop.spark.status === "failed" ? meanwhile : null} />}
      {drop && !fresh && (
        <p className="mt-2 text-xs font-semibold tracking-[0.2em] text-ink/50 uppercase">From {shortDay(drop.date)}</p>
      )}
      {drop && <DropTiles drop={drop} done={done} />}
      {fresh && drop && <WarmTodaysPages date={drop.date} urls={todaysPageUrls(drop)} />}

      <Link
        href="/archive"
        className="mt-3 flex min-h-13 items-center justify-between rounded-card bg-white/[0.04] px-5 text-sm font-semibold text-ink/80 ring-1 ring-white/10 transition-colors hover:bg-white/[0.07] active:scale-[0.98]"
      >
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="text-lg">
            🗂️
          </span>
          Past drops
        </span>
        <span aria-hidden="true" className="text-ink/50">
          →
        </span>
      </Link>
    </div>
  );
}
