import { z } from "zod";
import type { Drop } from "@/lib/content/schema";
import { KEYS, type Store } from "@/lib/store";

/** A browser push subscription as `PushSubscription.toJSON()` gives it. */
export const PushSubSchema = z.object({
  endpoint: z
    .string()
    .max(2048)
    .refine((v) => {
      try {
        return new URL(v).protocol === "https:";
      } catch {
        return false;
      }
    }, "endpoint must be an https URL"),
  keys: z.object({ p256dh: z.string().min(1).max(512), auth: z.string().min(1).max(512) }),
});
export type PushSub = z.infer<typeof PushSubSchema>;

export const MAX_SUBSCRIPTIONS = 5;
const GENERIC_BODY = "Your daily drop is here";

export type PushSender = (sub: PushSub, payload: string) => Promise<void>;

export async function listSubscriptions(store: Store): Promise<PushSub[]> {
  return (await store.get<PushSub[]>(KEYS.push)) ?? [];
}

/** Validates, then stores. The same endpoint twice keeps one (the latest, moved to the end); only the newest five stay. */
export async function saveSubscription(store: Store, sub: PushSub): Promise<void> {
  const parsed = PushSubSchema.parse(sub);
  await store.update<PushSub[]>(KEYS.push, (current) =>
    [...(current ?? []).filter((s) => s.endpoint !== parsed.endpoint), parsed].slice(-MAX_SUBSCRIPTIONS),
  );
}

export async function removeSubscription(store: Store, endpoint: string): Promise<void> {
  await store.update<PushSub[]>(KEYS.push, (current) => (current ?? []).filter((s) => s.endpoint !== endpoint));
}

/**
 * The real sender, or null when any of VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT is
 * missing (then nothing is sent). `web-push` is loaded on first send only.
 */
export function createWebPushSender(env: Record<string, string | undefined>): PushSender | null {
  const { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = env;
  if (!pub || !priv || !subject) return null;
  return async (sub, payload) => {
    const webpush = (await import("web-push")).default;
    await webpush.sendNotification(sub, payload, { vapidDetails: { subject, publicKey: pub, privateKey: priv }, TTL: 12 * 60 * 60, timeout: 10_000 });
  };
}

const statusOf = (e: unknown) => (typeof e === "object" && e !== null && "statusCode" in e ? (e as { statusCode: unknown }).statusCode : undefined);

/**
 * Tells every subscribed device that the drop is ready. Returns how many were sent. A 404 or 410
 * means the subscription is gone for good and it is removed; any other failure keeps it.
 */
export async function notifyDropReady(store: Store, drop: Drop, send?: PushSender): Promise<number> {
  const subs = await listSubscriptions(store);
  if (subs.length === 0) return 0;
  const sender = send ?? createWebPushSender(process.env);
  if (!sender) return 0;

  const payload = JSON.stringify({
    title: "Today's drop is ready",
    body: drop.spark.status === "ok" ? drop.spark.data.title : GENERIC_BODY,
    url: "/",
  });
  const results = await Promise.allSettled(subs.map((s) => sender(s, payload)));

  const gone = new Set<string>();
  let sent = 0;
  results.forEach((r, i) => {
    if (r.status === "fulfilled") sent++;
    else if (statusOf(r.reason) === 404 || statusOf(r.reason) === 410) gone.add(subs[i].endpoint);
  });
  if (gone.size > 0) await store.update<PushSub[]>(KEYS.push, (current) => (current ?? []).filter((s) => !gone.has(s.endpoint)));
  return sent;
}
