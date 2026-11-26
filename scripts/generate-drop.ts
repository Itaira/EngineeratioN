import nextEnv from "@next/env";
import { createClaudeAi } from "../src/lib/ai/claude";
import { buildDropLocked, skipLine } from "../src/lib/drop/build-lock";
import { getStore } from "../src/lib/store";
import { israelDate } from "../src/lib/time";

// `npm run drop:generate [-- --date=YYYY-MM-DD]`: builds (or repairs) a drop with the real model
// against the local store, the same way the cron route does, and prints each section's status.
// Without --date it builds today's (Israel time). Exits 1 if the key is missing or a section failed.
// Shares the build lock with the cron route and "Generate now": exits 0 without building if one is
// running or the date has used its build runs (the retry limit).

// @next/env is CommonJS, so its named export is reached through the default import.
nextEnv.loadEnvConfig(process.cwd(), true);

/** Noon in Israel on the date, so `israelDate(now)` is that date whatever the DST offset. */
function noonInIsrael(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 12);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hourCycle: "h23" }).format(guess),
  );
  return new Date(guess - (hour - 12) * 3_600_000);
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseNow(args: string[]): Date {
  const arg = args.find((a) => a.startsWith("--date="));
  if (!arg) return new Date();
  const date = arg.slice("--date=".length);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`--date must be YYYY-MM-DD (got "${date}").`);
  const now = noonInIsrael(date);
  if (Number.isNaN(now.getTime()) || israelDate(now) !== date) fail(`--date is not a real date: ${date}.`);
  return now;
}

const now = parseNow(process.argv.slice(2));
if (!process.env.ANTHROPIC_API_KEY) {
  fail("ANTHROPIC_API_KEY is not set. Add it to .env.local, then run npm run drop:generate again.");
}

const store = getStore();
const run = await buildDropLocked({ ai: createClaudeAi(store, () => new Date()), store, now });
if (!run.ran) {
  console.log(skipLine(run.date, run.skipped));
  process.exit(0);
}
const drop = run.value;

console.log(`Drop for ${drop.date}`);
let failed = 0;
for (const name of ["spark", "wider", "signal", "founder"] as const) {
  const s = drop[name];
  if (s.status === "failed") failed++;
  console.log(`  ${name.padEnd(8)} ${s.status === "ok" ? "ok" : `failed: ${s.error}`}`);
}
console.log(`  ${"quest".padEnd(8)} ${drop.quest ? drop.quest.title : "none"}`);
if (failed > 0) {
  console.log(`\n${failed} section(s) failed. Run the command again to rebuild only those.`);
  process.exitCode = 1;
}
