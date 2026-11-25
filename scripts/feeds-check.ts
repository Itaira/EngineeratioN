import { fetchFeedItems, readSource } from "../src/lib/news/fetch";
import { SOURCES } from "../src/lib/news/sources";

// Live check: requests each public feed once and prints how many items each source parses to
// (before the time window and caps), then the final merged list size.
// Sends only the generic User-Agent; no personal data.
const now = new Date();
let live = 0;
for (const s of SOURCES) {
  try {
    const items = await readSource(s, fetch, now);
    if (items.length > 0) live++;
    console.log(`${items.length > 0 ? "OK  " : "ZERO"} ${s.name.padEnd(24)} ${String(items.length).padStart(3)} items  ${s.url}`);
  } catch (err) {
    console.log(`FAIL ${s.name.padEnd(24)} ${(err as Error).message}  ${s.url}`);
  }
}
const merged = await fetchFeedItems(now);
console.log("\nKept after window, dedup and round-robin cap:");
for (const s of SOURCES) console.log(`  ${s.name.padEnd(24)} ${merged.filter((i) => i.source === s.name).length}`);
console.log(`\n${live}/${SOURCES.length} sources returned items; fetchFeedItems keeps ${merged.length} after window, dedup and caps.`);
