"use server";

import { requireSession } from "@/lib/auth/require-session";
import { removeSubscription, saveSubscription, PushSubSchema, type PushSub } from "@/lib/push/service";
import { getStore } from "@/lib/store";

/** Saves this device's push subscription (validated; at most five are kept). */
export async function subscribePushAction(sub: PushSub): Promise<void> {
  await requireSession();
  await saveSubscription(getStore(), PushSubSchema.parse(sub));
}

/** Removes one device's subscription by its endpoint. */
export async function unsubscribePushAction(endpoint: string): Promise<void> {
  await requireSession();
  if (typeof endpoint !== "string" || endpoint.length === 0 || endpoint.length > 2048) throw new Error("invalid endpoint");
  await removeSubscription(getStore(), endpoint);
}
