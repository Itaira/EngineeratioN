// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
const requireSession = vi.fn();
const revalidatePath = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));

const { requestTopicAction } = await import("./map");
const { getProgress, markTopicServed } = await import("@/lib/progress/service");
const { pickSparkTopic, seededRng } = await import("@/lib/curriculum/picker");

const TOPIC = "circuits-linear-systems/bode-frequency-response";

beforeEach(() => {
  store = new MemoryStore();
  requireSession.mockReset().mockResolvedValue(undefined);
  revalidatePath.mockReset();
});

describe("requestTopicAction", () => {
  it("stores the request, which the picker then serves first, and revalidates /map", async () => {
    await requestTopicAction(TOPIC);
    const progress = await getProgress(store);
    expect(progress.requestedTopicId).toBe(TOPIC);
    expect(pickSparkTopic({ progress, today: "2026-11-27", rng: seededRng("x") })).toMatchObject({ bucket: "requested", topic: { id: TOPIC } });
    expect(revalidatePath).toHaveBeenCalledWith("/map");
  });

  it("checks the session first", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(requestTopicAction(TOPIC)).rejects.toThrow("unauthorized");
    expect((await getProgress(store)).requestedTopicId).toBeNull();
  });

  it("rejects an unknown topic, a non-string and a topic already served", async () => {
    await expect(requestTopicAction("nope/nothing")).rejects.toThrow();
    await expect(requestTopicAction(3 as never)).rejects.toThrow();
    await markTopicServed(store, TOPIC, "2026-11-20");
    await expect(requestTopicAction(TOPIC)).rejects.toThrow("already served");
    expect((await getProgress(store)).requestedTopicId).toBeNull();
  });
});
