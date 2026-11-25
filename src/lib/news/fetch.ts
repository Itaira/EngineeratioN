import Parser from "rss-parser";
import { SOURCES, type Source } from "./sources";

export type FeedItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  summary: string;
};

type RawItem = Omit<FeedItem, "id">;

const TIMEOUT_MS = 8000;
const HOUR = 3_600_000;
const MIN_RECENT = 15;
const PER_SOURCE_CAP = 12;
const TOTAL_CAP = 60;
const SUMMARY_MAX = 300;
const USER_AGENT = "engineeration-feed-reader";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function cleanSummary(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : " ";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, SUMMARY_MAX).trim();
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** Valid date within clock skew becomes "now" when in the future; unparseable dates yield null. */
function normalizeDate(value: unknown, now: Date): string | null {
  if (typeof value !== "string" || !value) return null;
  const t = Date.parse(value);
  if (Number.isNaN(t)) return null;
  return new Date(Math.min(t, now.getTime())).toISOString();
}

async function fetchText(source: Source, fetchImpl: typeof fetch): Promise<string> {
  const res = await fetchImpl(source.url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${source.name}: HTTP ${res.status}`);
  return res.text();
}

async function readHn(source: Source, text: string, now: Date): Promise<RawItem[]> {
  const json = JSON.parse(text) as { hits?: { title?: string; url?: string | null; created_at?: string }[] };
  const out: RawItem[] = [];
  for (const hit of json.hits ?? []) {
    const publishedAt = normalizeDate(hit.created_at, now);
    if (!hit.title || !isHttpUrl(hit.url) || !publishedAt) continue;
    out.push({ title: hit.title.trim(), url: hit.url, source: source.name, publishedAt, summary: "" });
  }
  return out;
}

async function readRss(source: Source, text: string, now: Date): Promise<RawItem[]> {
  const feed = await new Parser().parseString(text);
  const out: RawItem[] = [];
  for (const it of feed.items) {
    const publishedAt = normalizeDate(it.isoDate ?? it.pubDate, now);
    const title = it.title?.trim();
    if (!title || !isHttpUrl(it.link) || !publishedAt) continue;
    const raw = it.contentSnippet ?? it.content ?? it.summary ?? "";
    // arXiv abstracts come as "arXiv:... Announce Type: new Abstract: <text>".
    const abstract = raw.includes("Abstract:") ? raw.slice(raw.indexOf("Abstract:") + 9) : raw;
    out.push({ title, url: it.link, source: source.name, publishedAt, summary: cleanSummary(abstract) });
  }
  return out;
}

export async function readSource(source: Source, fetchImpl: typeof fetch, now: Date): Promise<RawItem[]> {
  const text = await fetchText(source, fetchImpl);
  return source.kind === "hn" ? readHn(source, text, now) : readRss(source, text, now);
}

function select(all: RawItem[], now: Date, hours: number): { windowed: number; items: RawItem[] } {
  const cutoff = now.getTime() - hours * HOUR;
  const recent = all
    .filter((i) => Date.parse(i.publishedAt) >= cutoff)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const seen = new Set<string>();
  const queues = new Map<string, RawItem[]>();
  let windowed = 0;
  for (const item of recent) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    windowed++;
    const q = queues.get(item.source) ?? [];
    if (q.length < PER_SOURCE_CAP) q.push(item);
    queues.set(item.source, q);
  }
  // Round-robin: each source's newest remaining item in turn, so every source is represented first.
  const order = SOURCES.map((s) => queues.get(s.name) ?? []).filter((q) => q.length > 0);
  const out: RawItem[] = [];
  for (let round = 0; out.length < TOTAL_CAP; round++) {
    let took = false;
    for (const q of order) {
      if (round < q.length && out.length < TOTAL_CAP) {
        out.push(q[round]);
        took = true;
      }
    }
    if (!took) break;
  }
  out.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return { windowed, items: out };
}

/** Fetches every source in parallel; a failing source is skipped. Newest first, ids n1, n2, ... */
export async function fetchFeedItems(now: Date, fetchImpl: typeof fetch = fetch): Promise<FeedItem[]> {
  const settled = await Promise.allSettled(SOURCES.map((s) => readSource(s, fetchImpl, now)));
  const all = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  let chosen = select(all, now, 24);
  if (chosen.windowed < MIN_RECENT) chosen = select(all, now, 72);
  return chosen.items.map((item, i) => ({ id: `n${i + 1}`, ...item }));
}
