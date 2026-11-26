import { CAS_SCRIPT, type RedisLike } from "./redis-store";

/**
 * In-memory stand-in for the Redis client, for tests. It models compare-and-set honestly:
 * every command yields to the event loop before it takes effect, so two concurrent updates
 * really do read the same value and one of them loses the compare-and-set.
 */
export class FakeRedis implements RedisLike {
  readonly data = new Map<string, string>();
  casAttempts = 0;
  casConflicts = 0;
  scanCalls = 0;
  constructor(private readonly pageSize = 2) {}

  private tick(): Promise<void> {
    return new Promise((resolve) => setImmediate(resolve));
  }

  async get(key: string): Promise<string | null> {
    await this.tick();
    return this.data.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<unknown> {
    await this.tick();
    this.data.set(key, value);
    return "OK";
  }

  async eval(script: string, keys: string[], args: string[]): Promise<unknown> {
    if (script !== CAS_SCRIPT) throw new Error("FakeRedis only knows the compare-and-set script");
    await this.tick();
    // The body below is the script, run atomically (no await between read and write).
    this.casAttempts++;
    const cur = this.data.get(keys[0]);
    const matches = cur === undefined ? args[0] === "" : cur === args[0];
    if (!matches) {
      this.casConflicts++;
      return 0;
    }
    this.data.set(keys[0], args[1]);
    return 1;
  }

  async scan(cursor: string | number, opts: { match: string; count: number }): Promise<[string, string[]]> {
    await this.tick();
    this.scanCalls++;
    // Only the pattern shape the store sends: escaped literal prefix followed by "*".
    if (!opts.match.endsWith("*")) throw new Error("unexpected match pattern");
    const prefix = opts.match.slice(0, -1).replace(/\\(.)/g, "$1");
    const all = [...this.data.keys()].sort();
    const start = Number(cursor);
    const page = all.slice(start, start + this.pageSize);
    const next = start + this.pageSize >= all.length ? "0" : String(start + this.pageSize);
    return [next, page.filter((k) => k.startsWith(prefix))];
  }
}
