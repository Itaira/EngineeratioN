# Storage and time

All persistence goes through one key-value `Store` (`src/lib/store/types.ts`). Values are JSON; returned values are copies, so callers cannot mutate what is stored.

```ts
get<T>(key): Promise<T | null>
set<T>(key, value): Promise<void>
update<T>(key, fn): Promise<T>   // read-modify-write, serialized per key, returns new value
keys(prefix): Promise<string[]>
```

## Key layout (`src/lib/store/keys.ts`)

`drop:<YYYY-MM-DD>`, `progress`, `quests`, `ideas`, `usage:<YYYY-MM>`, `flags` (a list of `{ date, section, cardIndex, at }` card reports, see [app UI](app-ui.md#flagging)), `push`, `auth:fails`, `building:<YYYY-MM-DD>` (start time in ms of an in-flight drop build from any caller, `null` when none; see [app UI](app-ui.md#generate-now)).

## Implementations

- `FileStore(dir)`: one file per key, name is the URI-encoded key plus `.json` (reversible, so `keys()` returns original keys). Writes go to a temp file then rename. Local data lives in `.data/` under the project root (git-ignored).
- `MemoryStore`: same contract, for tests.
- `getStore()` (`src/lib/store/index.ts`): one shared instance per process. It is the single place where Task 18 will switch to a cloud store when its env vars exist.

Both share `KeyLock`, a per-key promise chain, so concurrent `update` calls in one process do not lose writes. This does not protect across processes.

## Time (`src/lib/time.ts`)

Dates are `YYYY-MM-DD` strings in Asia/Jerusalem. Helpers: `israelDate`, `addDays`, `daysBetween`, `weekStart` (Sunday), `monthKey`, `daysLeftInMonth`, and `shortDay` for display (`2026-11-26` → `Thu 26 Nov`).
