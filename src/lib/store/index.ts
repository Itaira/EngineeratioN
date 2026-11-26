import path from "node:path";
import { Redis } from "@upstash/redis";
import { FileStore } from "./file-store";
import { RedisStore } from "./redis-store";
import type { Store } from "./types";

export type { Store } from "./types";
export { KEYS } from "./keys";

let instance: Store | undefined;

/**
 * REST credentials of the Redis store. The Vercel Marketplace Upstash integration injects the
 * `KV_REST_API_*` names; `UPSTASH_REDIS_REST_*` is Upstash's own convention.
 */
function redisCredentials(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

/** One shared store per process: Redis when its variables exist, local files otherwise. */
export function getStore(): Store {
  if (!instance) {
    const creds = redisCredentials();
    if (creds) {
      // automaticDeserialization off: the store does its own JSON, so it gets the raw string back.
      instance = new RedisStore(new Redis({ ...creds, automaticDeserialization: false }));
    } else if (process.env.VERCEL) {
      throw new Error(
        "No Redis store configured: set KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN). " +
          "Provision one through the Vercel Marketplace (see docs/deploy.md); the serverless filesystem is ephemeral.",
      );
    } else {
      instance = new FileStore(path.join(process.cwd(), ".data"));
    }
  }
  return instance;
}

/** Test hook: forget the shared instance so the next getStore() re-reads the environment. */
export function resetStoreForTests(): void {
  instance = undefined;
}
