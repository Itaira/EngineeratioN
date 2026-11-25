import nextEnv from "@next/env";
import { DropSchema } from "../src/lib/content/schema";
import { getDrop } from "../src/lib/drop/read";
import { getStore, KEYS } from "../src/lib/store";
import { israelDate } from "../src/lib/time";
import { sampleDrop } from "../src/test/fixtures/sample-drop";

// `npm run seed`: writes the sample drop under today's date (Israel time) in the local store,
// so the app has something to show without an API key. Replaces any drop already stored for today.

// @next/env is CommonJS, so its named export is reached through the default import.
nextEnv.loadEnvConfig(process.cwd(), true);

const store = getStore();
const date = israelDate();
const replacing = (await getDrop(store, date)) !== null;
await store.set(KEYS.drop(date), DropSchema.parse({ ...sampleDrop, date, generatedAt: new Date().toISOString() }));
console.log(`${replacing ? "Replaced" : "Wrote"} the sample drop for ${date}.`);
