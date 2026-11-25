import path from "node:path";
import { FileStore } from "./file-store";
import type { Store } from "./types";

export type { Store } from "./types";
export { KEYS } from "./keys";

let instance: Store | undefined;

/** One shared store per process. Task 18 adds the cloud-store branch here. */
export function getStore(): Store {
  if (!instance) {
    // Single switch point: return a cloud store here when its env vars exist (Task 18).
    instance = new FileStore(path.join(process.cwd(), ".data"));
  }
  return instance;
}
