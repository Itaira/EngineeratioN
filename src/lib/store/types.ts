/** Small key-value persistence used by everything. Values must be JSON-serializable. */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  /** Read-modify-write, serialized per key. Returns the new value. */
  update<T>(key: string, fn: (current: T | null) => T): Promise<T>;
  /** All stored keys starting with prefix (use "" for all). */
  keys(prefix: string): Promise<string[]>;
}
