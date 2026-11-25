import { KeyLock } from "./key-lock";
import type { Store } from "./types";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export class MemoryStore implements Store {
  private data = new Map<string, string>();
  private lock = new KeyLock();

  async get<T>(key: string): Promise<T | null> {
    const raw = this.data.get(key);
    return raw === undefined ? null : (JSON.parse(raw) as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.lock.run(key, async () => {
      this.data.set(key, JSON.stringify(value));
    });
  }

  update<T>(key: string, fn: (current: T | null) => T): Promise<T> {
    return this.lock.run(key, async () => {
      const raw = this.data.get(key);
      const next = fn(raw === undefined ? null : (JSON.parse(raw) as T));
      this.data.set(key, JSON.stringify(next));
      return clone(next);
    });
  }

  async keys(prefix: string): Promise<string[]> {
    return [...this.data.keys()].filter((k) => k.startsWith(prefix));
  }
}
