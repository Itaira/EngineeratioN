import nextEnv from "@next/env";
import { DropSchema } from "../src/lib/content/schema";
import { getDrop } from "../src/lib/drop/read";
import { getStore, KEYS } from "../src/lib/store";
import { israelDate } from "../src/lib/time";
import { sampleDropHe } from "../src/test/fixtures/sample-drop-he";
import { seedRefusal } from "./seed-guard";

// `npm run seed`: writes the Hebrew sample drop under today's date (Israel time) in the local store,
// so the app has something to show without an API key. Replaces any drop already stored for today.
// Refuses (exit 1) when cloud store credentials are set, so it can never overwrite a real drop.

// @next/env is CommonJS, so its named export is reached through the default import.
nextEnv.loadEnvConfig(process.cwd(), true);

const refusal = seedRefusal(process.env);
if (refusal) {
  console.error(refusal);
  process.exit(1);
}

const store = getStore();
const date = israelDate();
const replacing = (await getDrop(store, date)) !== null;
await store.set(KEYS.drop(date), DropSchema.parse({ ...sampleDropHe, date, generatedAt: new Date().toISOString() }));
console.log(`${replacing ? "Replaced" : "Wrote"} the Hebrew sample drop for ${date}.`);
