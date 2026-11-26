// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { createWebPushSender, listSubscriptions, MAX_SUBSCRIPTIONS, notifyDropReady, removeSubscription, saveSubscription, type PushSender, type PushSub } from "./service";

const sub = (n: number): PushSub => ({ endpoint: `https://push.example/send/${n}`, keys: { p256dh: `p${n}`, auth: `a${n}` } });

describe("saveSubscription", () => {
  it("keeps one entry when the same endpoint is saved twice (latest keys win)", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    await saveSubscription(store, { ...sub(1), keys: { p256dh: "new", auth: "new" } });
    expect(await listSubscriptions(store)).toEqual([{ ...sub(1), keys: { p256dh: "new", auth: "new" } }]);
  });

  it("keeps at most five, dropping the oldest", async () => {
    const store = new MemoryStore();
    for (let i = 1; i <= MAX_SUBSCRIPTIONS + 2; i++) await saveSubscription(store, sub(i));
    const endpoints = (await listSubscriptions(store)).map((s) => s.endpoint);
    expect(endpoints).toEqual([3, 4, 5, 6, 7].map((i) => sub(i).endpoint));
  });

  it("refuses a subscription that is not https or has empty keys, and saves nothing", async () => {
    const store = new MemoryStore();
    await expect(saveSubscription(store, { ...sub(1), endpoint: "http://push.example/1" })).rejects.toThrow();
    await expect(saveSubscription(store, { ...sub(1), endpoint: "not a url" })).rejects.toThrow();
    await expect(saveSubscription(store, { ...sub(1), keys: { p256dh: "", auth: "a" } })).rejects.toThrow();
    await expect(saveSubscription(store, { endpoint: sub(1).endpoint } as unknown as PushSub)).rejects.toThrow();
    expect(await store.get(KEYS.push)).toBeNull();
  });
});

describe("removeSubscription", () => {
  it("removes one endpoint and leaves the others", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    await saveSubscription(store, sub(2));
    await removeSubscription(store, sub(1).endpoint);
    expect(await listSubscriptions(store)).toEqual([sub(2)]);
  });
});

describe("notifyDropReady", () => {
  it("sends to every subscription and removes one that answers 410, returning how many were sent", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    await saveSubscription(store, sub(2));
    const send = vi.fn(async (s: PushSub) => {
      if (s.endpoint === sub(2).endpoint) throw { statusCode: 410 };
    });
    expect(await notifyDropReady(store, sampleDrop, send)).toBe(1);
    expect(await listSubscriptions(store)).toEqual([sub(1)]);
  });

  it("also removes on 404", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    expect(await notifyDropReady(store, sampleDrop, async () => Promise.reject({ statusCode: 404 }))).toBe(0);
    expect(await listSubscriptions(store)).toEqual([]);
  });

  it("keeps the subscription when the push service answers 500", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    expect(await notifyDropReady(store, sampleDrop, async () => Promise.reject({ statusCode: 500 }))).toBe(0);
    expect(await listSubscriptions(store)).toEqual([sub(1)]);
  });

  it("keeps a subscription saved while the sends were in flight", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    const send = async () => {
      await saveSubscription(store, sub(2));
      throw { statusCode: 410 };
    };
    await notifyDropReady(store, sampleDrop, send);
    expect(await listSubscriptions(store)).toEqual([sub(2)]);
  });

  it("sends JSON { title, body, url } with the Spark title as the body", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    const send = vi.fn<PushSender>(async () => {});
    await notifyDropReady(store, sampleDrop, send);
    if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
    expect(send).toHaveBeenCalledTimes(1);
    expect(JSON.parse(send.mock.calls[0][1])).toEqual({ title: "Today's drop is ready", body: sampleDrop.spark.data.title, url: "/" });
  });

  it("uses the generic body when Spark did not build", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    const send = vi.fn<PushSender>(async () => {});
    await notifyDropReady(store, { ...sampleDrop, spark: { status: "failed", error: "x" } }, send);
    expect(JSON.parse(send.mock.calls[0][1]).body).toBe("Your daily drop is here");
  });

  it("returns 0 without subscriptions", async () => {
    const send = vi.fn(async () => {});
    expect(await notifyDropReady(new MemoryStore(), sampleDrop, send)).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it("the default sender sends nothing and does not throw when a VAPID variable is missing", async () => {
    const store = new MemoryStore();
    await saveSubscription(store, sub(1));
    vi.stubEnv("VAPID_PUBLIC_KEY", "pub");
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    vi.stubEnv("VAPID_SUBJECT", "mailto:a@b.c");
    expect(createWebPushSender(process.env)).toBeNull();
    expect(await notifyDropReady(store, sampleDrop)).toBe(0);
    expect(await listSubscriptions(store)).toEqual([sub(1)]);
    vi.unstubAllEnvs();
  });
});
