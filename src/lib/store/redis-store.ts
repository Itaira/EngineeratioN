import type { Store } from "./types";

/** The only client commands the store uses. `@upstash/redis` satisfies it; tests inject a fake. */
export interface RedisLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  eval(script: string, keys: string[], args: string[]): Promise<unknown>;
  scan(cursor: string | number, opts: { match: string; count: number }): Promise<[string | number, string[]]>;
}

/**
 * Compare-and-set, run atomically on the server: write ARGV[2] only if the key still holds
 * ARGV[1] (an empty ARGV[1] means "the key must not exist"). Returns 1 on success, 0 on conflict.
 */
export const CAS_SCRIPT = `local cur = redis.call('GET', KEYS[1])
if (cur == false and ARGV[1] == '') or cur == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2])
  return 1
end
return 0`;

const PREFIX = "eng:";

export interface RedisStoreOptions {
  /** Attempts per `update` before giving up. */
  maxAttempts?: number;
  /** Base backoff in ms; each retry waits a random time up to base * attempt. */
  backoffMs?: number;
}

const escapeGlob = (s: string) => s.replace(/[\\*?[\]]/g, "\\$&");

/** Store on a Redis-compatible server (Upstash via the Vercel Marketplace). */
export class RedisStore implements Store {
  private readonly maxAttempts: number;
  private readonly backoffMs: number;

  constructor(
    private readonly client: RedisLike,
    options: RedisStoreOptions = {},
  ) {
    this.maxAttempts = options.maxAttempts ?? 25;
    this.backoffMs = options.backoffMs ?? 20;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(PREFIX + key);
    return raw === null ? null : (JSON.parse(raw) as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.client.set(PREFIX + key, JSON.stringify(value));
  }

  /**
   * Optimistic compare-and-set across function instances: read the raw value, compute, write only
   * if it is unchanged, otherwise re-read and run `fn` again with the fresh value.
   */
  async update<T>(key: string, fn: (current: T | null) => T): Promise<T> {
    const redisKey = PREFIX + key;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      const raw = await this.client.get(redisKey);
      const next = fn(raw === null ? null : (JSON.parse(raw) as T));
      const nextRaw = JSON.stringify(next);
      const done = await this.client.eval(CAS_SCRIPT, [redisKey], [raw ?? "", nextRaw]);
      if (Number(done) === 1) return JSON.parse(nextRaw) as T;
      await new Promise((r) => setTimeout(r, Math.random() * this.backoffMs * attempt));
    }
    throw new Error(`RedisStore: could not update "${key}" after ${this.maxAttempts} attempts (too much contention)`);
  }

  async keys(prefix: string): Promise<string[]> {
    const match = `${escapeGlob(PREFIX + prefix)}*`;
    const found = new Set<string>();
    let cursor: string | number = "0";
    do {
      const [next, batch] = await this.client.scan(cursor, { match, count: 500 });
      for (const k of batch) if (k.startsWith(PREFIX + prefix)) found.add(k.slice(PREFIX.length));
      cursor = String(next);
    } while (cursor !== "0");
    return [...found];
  }
}
