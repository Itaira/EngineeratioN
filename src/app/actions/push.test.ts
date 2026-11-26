// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
const requireSession = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));

const { subscribePushAction, unsubscribePushAction } = await import("./push");
const { listSubscriptions } = await import("@/lib/push/service");

const sub = { endpoint: "https://push.example/send/1", keys: { p256dh: "p", auth: "a" } };

beforeEach(() => {
  store = new MemoryStore();
  requireSession.mockReset().mockResolvedValue(undefined);
});

describe("push actions", () => {
  it("subscribe saves a valid subscription", async () => {
    await subscribePushAction(sub);
    expect(await listSubscriptions(store)).toEqual([sub]);
  });

  it("subscribe refuses bad input and saves nothing", async () => {
    for (const bad of [null, "x", {}, { ...sub, endpoint: "http://insecure.example" }, { ...sub, keys: { p256dh: "", auth: "a" } }]) {
      await expect(subscribePushAction(bad as never)).rejects.toThrow();
    }
    expect(await listSubscriptions(store)).toEqual([]);
  });

  it("unsubscribe removes one endpoint", async () => {
    await subscribePushAction(sub);
    await subscribePushAction({ ...sub, endpoint: "https://push.example/send/2" });
    await unsubscribePushAction(sub.endpoint);
    expect((await listSubscriptions(store)).map((s) => s.endpoint)).toEqual(["https://push.example/send/2"]);
    await expect(unsubscribePushAction(5 as never)).rejects.toThrow();
  });

  it("checks the session first and does nothing without one", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(subscribePushAction(sub)).rejects.toThrow("unauthorized");
    await expect(unsubscribePushAction(sub.endpoint)).rejects.toThrow("unauthorized");
    expect(await listSubscriptions(store)).toEqual([]);
  });
});
