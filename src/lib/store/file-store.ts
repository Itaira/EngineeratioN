import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { KeyLock } from "./key-lock";
import type { Store } from "./types";

const EXT = ".json";

// Keys contain ':' and '/', so file names are the URI-encoded key (reversible).
const toFile = (key: string) => encodeURIComponent(key) + EXT;
const toKey = (file: string) => decodeURIComponent(file.slice(0, -EXT.length));

export class FileStore implements Store {
  private lock = new KeyLock();

  constructor(private readonly dir: string) {}

  private async read<T>(key: string): Promise<T | null> {
    try {
      return JSON.parse(await readFile(path.join(this.dir, toFile(key)), "utf8")) as T;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }

  // Write to a temp file then rename, so a crash never leaves half-written JSON.
  private async write(key: string, value: unknown): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const target = path.join(this.dir, toFile(key));
    const tmp = `${target}.${randomUUID()}.tmp`;
    await writeFile(tmp, JSON.stringify(value), "utf8");
    await rename(tmp, target);
  }

  get<T>(key: string): Promise<T | null> {
    return this.read<T>(key);
  }

  set<T>(key: string, value: T): Promise<void> {
    return this.lock.run(key, () => this.write(key, value));
  }

  update<T>(key: string, fn: (current: T | null) => T): Promise<T> {
    return this.lock.run(key, async () => {
      const next = fn(await this.read<T>(key));
      await this.write(key, next);
      return JSON.parse(JSON.stringify(next)) as T;
    });
  }

  async keys(prefix: string): Promise<string[]> {
    let files: string[];
    try {
      files = await readdir(this.dir);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }
    return files.filter((f) => f.endsWith(EXT)).map(toKey).filter((k) => k.startsWith(prefix));
  }
}
