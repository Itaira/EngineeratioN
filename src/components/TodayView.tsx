import Link from "next/link";
import type { ReactNode } from "react";
import type { GenerateResult } from "@/app/actions/drop";
import type { Drop, SectionId } from "@/lib/content/schema";
import { todaysPageUrls } from "@/lib/pwa/client";
import { currentStreak } from "@/lib/progress/streak";
import type { Streak } from "@/lib/progress/types";
import { shortDay } from "@/lib/time";
import { GenerateNowButton } from "./GenerateNowButton";
import { IconArrowRight, IconGear } from "./keynote/icons";
import { InstallHint } from "./InstallHint";
import { Luminous } from "./keynote/Luminous";
import { statement } from "./keynote/WordLight";
import { sectionDrawing } from "./keynote/objects";
import { accentStyle } from "./sections";
import { Chapter } from "./today/Chapter";
import { SparkHero } from "./today/SparkHero";
import { StartPill } from "./today/StartPill";
import { Stats } from "./today/Stats";
import { UnlockFlood } from "./today/UnlockFlood";
import { WarmTodaysPages } from "./WarmTodaysPages";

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
  /** How many topics are lit (done) so far, for the stats row. */
  lit?: number;
};

const BUILT_SECTIONS = ["spark", "wider", "signal", "founder"] as const;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long" });
/** "Thursday", for a `YYYY-MM-DD` that is already an Israel date. */
const weekday = (date: string) => weekdayFormat.format(new Date(`${date}T00:00:00Z`));

function GearLink() {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      className="press absolute top-[-6px] right-[-10px] z-10 grid size-11 place-items-center rounded-full text-mute transition-colors hover:text-ink"
    >
      <IconGear className="size-[22px]" />
    </Link>
  );
}

/** No drop for today: an unlit object, one statement, one button. The first screen still has everything to act on. */
function NotReady({ drop, today, generate }: { drop: Drop | null; today: string; generate: TodayViewProps["generate"] }) {
  return (
    <section className="relative pt-1" style={accentStyle("var(--color-spark)")}>
      <p className="eyebrow">
        <span className="text-ink">{weekday(today)}</span> · Spark
      </p>
      <div aria-hidden="true" className="relative -mx-4 mt-5 h-[150px]">
        <Luminous drawing={sectionDrawing("spark")} className="absolute inset-x-6 inset-y-0" litStyle={{ opacity: 0 }} />
      </div>
      <h2 className="mt-2 text-[44px] leading-[0.98] font-bold tracking-[-0.045em] text-balance">Today&apos;s drop isn&apos;t ready yet.</h2>
      <p className="mt-3 text-[17px] leading-snug text-mute">
        {drop ? "Your latest drop is below. Or build today's right now." : "Build it right now and it lands here in a minute or two."}
      </p>
      <div className="mt-6">
        <GenerateNowButton generate={generate} />
      </div>
    </section>
  );
}

/** Today's drop exists but a section failed: retry the same locked build, and offer an earlier lesson if Spark is out. */
function Repair({ generate, meanwhile }: { generate: TodayViewProps["generate"]; meanwhile: { date: string; title: string } | null }) {
  return (
    <section className="relative mb-8 pt-1" style={accentStyle("var(--color-founder)")}>
      <h2 className="max-w-[18ch] text-[26px] leading-[1.05] font-semibold tracking-[-0.03em]">
        Some of today&apos;s drop didn&apos;t build. <span className="tone-quiet">The rest is here.</span>
      </h2>
      <div className="mt-4">
        <GenerateNowButton generate={generate} label="Try again" />
      </div>
      {meanwhile && (
        <Link href={`/lesson/${meanwhile.date}/spark`} className="press mt-1 flex min-h-12 items-center justify-between gap-3 text-[15px]">
          <span>
            <span className="text-mute">Meanwhile:</span> {meanwhile.title}
          </span>
          <IconArrowRight className="size-[18px] shrink-0 text-mute" />
        </Link>
      )}
    </section>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return <p className="font-mono text-[12px] tracking-tight text-mute">{tags.join(" · ")}</p>;
}

/**
 * The sections of one drop (Today, and a past day in the archive): the Spark launch, then four short
 * chapters, each lit from darkness as it scrolls in. `between` sits under the launch (Today's stats).
 */
export function DropTiles({
  drop,
  done,
  between,
  firstScreen = "",
  tail,
  showDay = true,
}: {
  drop: Drop;
  done: (s: SectionId) => boolean;
  between?: ReactNode;
  /** Classes for the block holding the launch and `between` (Today makes it exactly one screen tall). */
  firstScreen?: string;
  /** Closes the chapters column (Today's "Past drops"). */
  tail?: ReactNode;
  /** Name the weekday in the Spark's eyebrow (off on a past day, whose screen eyebrow already has the date). */
  showDay?: boolean;
}) {
  const { date, spark, wider, signal, founder, quest } = drop;
  const tags = signal.status === "ok" ? [...new Set(signal.data.stories.map((s) => s.tag))].slice(0, 3) : [];
  const lead = signal.status === "ok" ? signal.data.stories[0] : undefined;
  const founderLine =
    founder.status !== "ok"
      ? null
      : founder.data.kind === "teardown"
        ? { kicker: "Company teardown:", title: founder.data.company }
        : { kicker: "Today's problem:", title: founder.data.title };

  return (
    // From 1024px: the launch holds still on the left while the chapters scroll past on the right.
    <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-20">
      <div className={`lg:sticky lg:top-10 ${firstScreen}`}>
        <SparkHero
          href={spark.status === "ok" ? `/lesson/${date}/spark` : null}
          weekday={showDay ? weekday(date) : undefined}
          lesson={spark.status === "ok" ? spark.data : null}
          meta={spark.status === "ok" ? `${spark.data.minutes} min · ${count(spark.data.cards.length, "card", "cards")}` : undefined}
          done={done("spark")}
          grow={Boolean(firstScreen)}
        />
        {between}
      </div>
      {/* On Today the first screen ends at the Start pill: the chapters begin below the fold (under the
          pill and the tab bar), so no chapter title is ever cut off at rest. */}
      <div className={`flex flex-col lg:mt-0 lg:pt-0 ${firstScreen ? "mt-[9rem]" : "mt-6"}`}>
        <Chapter
          section="wider"
          href={wider.status === "ok" ? `/lesson/${date}/wider` : null}
          eyebrow={wider.status === "ok" ? <span>{wider.data.label}</span> : undefined}
          title={wider.status === "ok" ? statement(wider.data.title) : undefined}
          meta={wider.status === "ok" ? <p className="font-mono text-[12px] tracking-tight text-mute">{wider.data.minutes} min</p> : undefined}
          done={done("wider")}
        />
        <Chapter
          section="signal"
          flip
          href={signal.status === "ok" ? `/signal/${date}` : null}
          eyebrow={signal.status === "ok" ? count(signal.data.stories.length, "story", "stories") : undefined}
          title={lead ? statement(lead.title) : undefined}
          meta={tags.length > 0 ? <Tags tags={tags} /> : undefined}
          done={done("signal")}
        />
        <Chapter
          section="founder"
          href={founderLine ? `/founder/${date}` : null}
          title={
            founderLine ? (
              <>
                <span className="tone-quiet">{founderLine.kicker}</span> {statement(founderLine.title)}
              </>
            ) : undefined
          }
          done={done("founder")}
        />
        <Chapter
          section="levelup"
          flip
          href="/quests"
          title={
            quest ? (
              <>
                <span className="tone-quiet">This week&apos;s quest:</span> {statement(quest.title)}
              </>
            ) : (
              "Your quests."
            )
          }
        />
        {tail}
      </div>
    </div>
  );
}

/** The Today screen: a short vertical launch. Presentational: the page reads the store and passes everything in. */
export function TodayView({ drop, today, streak, completed, generate, meanwhile = null, lit = 0 }: TodayViewProps) {
  const fresh = drop !== null && drop.date === today;
  const someFailed = fresh && BUILT_SECTIONS.some((s) => drop[s].status === "failed");
  const finished = new Set(completed);
  const done = (section: SectionId) => drop !== null && finished.has(`${drop.date}:${section}`);
  const spark = fresh && drop.spark.status === "ok" ? drop.spark.data : null;
  const days = currentStreak(streak, today);
  const tail = (
    <>
      <div className="mt-4">
        <InstallHint />
      </div>
      <Link href="/archive" className="press mt-2 flex min-h-14 items-center justify-between text-[15px] text-mute transition-colors hover:text-ink">
        <span>Past drops</span>
        <IconArrowRight className="size-[18px]" />
      </Link>
    </>
  );

  return (
    <div className="relative flex flex-col pt-2">
      {/* The screen's name for assistive tech; the statements below are its h2s (as on the Map). */}
      <h1 className="sr-only">Today</h1>
      <UnlockFlood />
      <GearLink />

      {!fresh && <NotReady drop={drop} today={today} generate={generate} />}
      {someFailed && drop && <Repair generate={generate} meanwhile={drop.spark.status === "failed" ? meanwhile : null} />}
      {!fresh && (
        <div className="mt-10 lg:max-w-[560px]">
          <Stats streak={days} lit={lit} minutes={null} />
        </div>
      )}
      {drop && !fresh && <p className="eyebrow mt-14 mb-4">From {shortDay(drop.date)}</p>}
      {drop && (
        <DropTiles
          drop={drop}
          done={done}
          firstScreen={fresh ? "flex h-[calc(100svh-11.5rem-env(safe-area-inset-bottom))] min-h-min flex-col gap-9 lg:h-[calc(100svh-11rem)] lg:gap-7" : ""}
          tail={tail}
          between={
            fresh ? (
              <div className="rise" style={{ animationDelay: "500ms" }}>
                <Stats streak={days} lit={lit} minutes={spark ? spark.minutes : null} />
              </div>
            ) : undefined
          }
        />
      )}
      {!drop && tail}
      {fresh && drop && <WarmTodaysPages date={drop.date} urls={todaysPageUrls(drop)} />}

      {spark && drop && <StartPill href={`/lesson/${drop.date}/spark`} lesson={spark} done={done("spark")} />}
    </div>
  );
}
