/** The environment variables that make `getStore()` use the cloud (production) store. */
const CLOUD_STORE_VARS = ["KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"] as const;

/**
 * `npm run seed` writes the sample drop over today's. Against the cloud store that would replace a
 * real drop, so it refuses whenever any cloud store credential is set. Returns the one-line refusal,
 * or null when seeding the local file store is safe.
 */
export function seedRefusal(env: Record<string, string | undefined>): string | null {
  const set = CLOUD_STORE_VARS.filter((name) => env[name]);
  if (set.length === 0) return null;
  return `Refusing to seed: cloud store credentials are set (${set.join(", ")}), so the sample would overwrite a real drop. Remove them from the environment and .env.local to seed the local store.`;
}
