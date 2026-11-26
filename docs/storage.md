# Storage and time

All persistence goes through one key-value `Store` (`src/lib/store/types.ts`). Values are JSON; returned values are copies, so callers cannot mutate what is stored.

```ts
get<T>(key): Promise<T | null>
set<T>(key, value): Promise<void>
update<T>(key, fn): Promise<T>   // atomic read-modify-write, returns new value
keys(prefix): Promise<string[]>
```

## Rules for code that uses the store

- **`update` callbacks must be pure.** The cloud store re-runs the function after a compare-and-set conflict, so it must compute its result from its `current` argument alone and leave no side effect behind. A flag set inside the callback has to be decided afresh on every run (the build lock and the build run count reset theirs as the first statement; the login lockout assigns its on every run), and nothing may be appended, sent or logged from inside it. `MemoryStore` and `FileStore` run it once, so only the cloud store exposes a mistake; `src/lib/store/cloud-callers.test.ts` and `src/lib/drop/build-lock.test.ts` run the lockout, `completeLesson`, `recordUsage`, idea feedback and the build lock against `RedisStore(FakeRedis)` for that reason.
- **Schema changes must be additive, with defaults on read.** A stored drop that no longer parses as a `Drop` is treated as missing (`getDrop` logs a warning and returns `null`), so a breaking schema change would make every stored drop vanish from Today and the archive, and the next build would rebuild today's from scratch. Add fields as optional or nullable and fill them when reading; the progress service does this (`normalize`, including bringing old bare-number markers to `{ unit, setOn }`), as does the quests state (AI quests without a `week`).

## Key layout (`src/lib/store/keys.ts`)

`drop:<YYYY-MM-DD>`, `progress`, `quests`, `ideas`, `usage:<YYYY-MM>`, `flags` (a list of `{ date, section, cardIndex, at }` card reports, see [app UI](app-ui.md#flagging)), `push`, `auth:fails`, `building:<YYYY-MM-DD>` (start time in ms of an in-flight drop build from any caller, `null` when none; see [app UI](app-ui.md#generate-now)), `buildRuns:<YYYY-MM-DD>` (how many drop builds have started for that date, the retry limit; see [daily drop](daily-drop.md#one-build-at-a-time)).

## Implementations

- `FileStore(dir)`: one file per key, name is the URI-encoded key plus `.json` (reversible, so `keys()` returns original keys). Writes go to a temp file then rename. Local data lives in `.data/` under the project root (git-ignored).
- `MemoryStore`: same contract, for tests.
- `RedisStore(client)` (`redis-store.ts`): the cloud store, on a Redis-compatible server provisioned through the Vercel Marketplace (Upstash). Details below.
- `getStore()` (`src/lib/store/index.ts`): one shared instance per process. If `KV_REST_API_URL` and `KV_REST_API_TOKEN` (what the Marketplace Upstash integration injects) or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, it returns a `RedisStore` over `@upstash/redis`; otherwise a `FileStore`. **Production guard:** when `VERCEL` is set and no store variables exist, `getStore()` throws instead of using the serverless filesystem, which is ephemeral and per instance. `resetStoreForTests()` clears the shared instance.

One contract suite (`store.contract.test.ts`) runs against all three; `RedisStore` runs against `FakeRedis` (`fake-redis.ts`), so no test touches the network.

`MemoryStore` and `FileStore` share `KeyLock`, a per-key promise chain, so concurrent `update` calls in one process do not lose writes. That does not protect across processes, which is why the cloud store does not use it.

## The cloud store

- Keys are stored as `eng:<key>`, values as JSON strings. `get` of a missing key is `null`. `keys(prefix)` uses a cursor `SCAN` with an escaped `MATCH` (never `KEYS`) and returns keys without the `eng:` prefix.
- `update` is optimistic compare-and-set, atomic across function instances. It reads the raw value, runs `fn`, then a small server-side Lua script (`CAS_SCRIPT`) writes the new value only if the key still holds the raw value that was read. On a conflict it waits a short jittered backoff, re-reads, and runs `fn` again with the fresh value (so `fn` must be free of side effects). After 25 attempts it throws `could not update "<key>"`. The login lockout (`reserveAttempt`) and the drop build lock depend on this.
- `FakeRedis` yields to the event loop between every command and implements the compare-and-set honestly, so the 20-concurrent-updates test really produces conflicts and retries.
- Setup and the environment variables are in [deploy](deploy.md).

## Time (`src/lib/time.ts`)

Dates are `YYYY-MM-DD` strings in Asia/Jerusalem. Helpers: `israelDate`, `addDays`, `daysBetween`, `weekStart` (Sunday), `monthKey`, `daysLeftInMonth`, and `shortDay` for display (`2026-11-26` → `Thu 26 Nov`).
