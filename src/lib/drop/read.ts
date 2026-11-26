import { DropSchema, type Drop, type SectionId } from "@/lib/content/schema";
import { KEYS, type Store } from "@/lib/store";
import { addDays } from "@/lib/time";

const DROP_PREFIX = KEYS.drop("");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LOOKBACK_DAYS = 14;

/** The stored drop for a date. A stored value that no longer parses is treated as missing, so a re-run rebuilds it. */
export async function getDrop(store: Store, date: string): Promise<Drop | null> {
  const raw = await store.get<unknown>(KEYS.drop(date));
  if (raw === null) return null;
  const parsed = DropSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn(`stored drop for ${date} is not a valid drop and is ignored: ${parsed.error.message}`);
    return null;
  }
  return parsed.data;
}

/** Today's drop, else the newest of the previous 14 days. */
export async function latestDrop(store: Store, today: string): Promise<Drop | null> {
  const dates = Array.from({ length: LOOKBACK_DAYS + 1 }, (_, i) => addDays(today, -i));
  const drops = await Promise.all(dates.map((d) => getDrop(store, d)));
  return drops.find((d) => d !== null) ?? null;
}

/** Every date with a stored drop, newest first. */
async function dropDates(store: Store): Promise<string[]> {
  const keys = await store.keys(DROP_PREFIX);
  return keys
    .map((k) => k.slice(DROP_PREFIX.length))
    .filter((d) => DATE.test(d))
    .sort((a, b) => b.localeCompare(a));
}

export async function listDrops(
  store: Store,
): Promise<{ date: string; sparkTitle: string | null; widerTitle: string | null }[]> {
  const drops = await Promise.all((await dropDates(store)).map((d) => getDrop(store, d)));
  return drops
    .filter((d) => d !== null)
    .map((d) => ({
      date: d.date,
      sparkTitle: d.spark.status === "ok" ? d.spark.data.title : null,
      widerTitle: d.wider.status === "ok" ? d.wider.data.title : null,
    }));
}

/** The newest Spark lesson stored before `date` that built, for Today to offer while today's Spark failed. */
export async function latestSparkBefore(store: Store, date: string): Promise<{ date: string; title: string } | null> {
  for (const d of (await dropDates(store)).filter((d) => d < date)) {
    const drop = await getDrop(store, d);
    if (drop?.spark.status === "ok") return { date: d, title: drop.spark.data.title };
  }
  return null;
}

function titleOf(drop: Drop, section: "spark" | "wider" | "founder"): string | null {
  if (section === "founder") {
    if (drop.founder.status !== "ok") return null;
    const f = drop.founder.data;
    return f.kind === "teardown" ? f.lesson.title : f.title;
  }
  const s = drop[section];
  return s.status === "ok" ? s.data.title : null;
}

/**
 * Up to `limit` titles of one section from the stored drops, newest first; failed sections are skipped.
 * Founder titles are the teardown lesson title or the problem title. Drops are read `limit` at a time.
 */
export async function pastTitles(
  store: Store,
  section: "spark" | "wider" | "founder",
  limit: number,
  /** A date to leave out: a rewrite of that day's drop must not be told to avoid the lesson it replaces. */
  excludeDate?: string,
): Promise<string[]> {
  const dates = (await dropDates(store)).filter((d) => d !== excludeDate);
  const titles: string[] = [];
  for (let i = 0; i < dates.length && titles.length < limit; i += limit) {
    const drops = await Promise.all(dates.slice(i, i + limit).map((d) => getDrop(store, d)));
    for (const drop of drops) {
      const title = drop && titleOf(drop, section);
      if (title && titles.length < limit) titles.push(title);
    }
  }
  return titles;
}

export type SectionStatuses = Record<SectionId, "ok" | "failed">;

/** Each section's status in a drop (null for no drop), for the Settings "Today's drop" list. */
export function sectionStatuses(drop: Drop | null): SectionStatuses | null {
  if (!drop) return null;
  return { spark: drop.spark.status, wider: drop.wider.status, signal: drop.signal.status, founder: drop.founder.status };
}
