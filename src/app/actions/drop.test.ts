// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";

const buildDrop = vi.fn();
const requireSession = vi.fn();
const revalidatePath = vi.fn();
vi.mock("@/lib/drop/build", () => ({ buildDrop: (...a: unknown[]) => buildDrop(...a) }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));
vi.mock("@/lib/store", async (orig) => {
  const { MemoryStore } = await import("@/lib/store/memory-store");
  const store = new MemoryStore();
  return { ...(await orig<typeof import("@/lib/store")>()), getStore: () => store };
});

const { generateNow } = await import("./drop");
const { getStore, KEYS } = await import("@/lib/store");
const { israelDate } = await import("@/lib/time");

beforeEach(() => {
  buildDrop.mockReset().mockResolvedValue(sampleDrop);
  requireSession.mockReset().mockResolvedValue(undefined);
  revalidatePath.mockReset();
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await getStore().set(KEYS.buildRuns(israelDate()), null);
});

describe("generateNow", () => {
  it("checks the session before anything else", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(generateNow()).rejects.toThrow("unauthorized");
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("returns a plain message without an API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await generateNow()).toEqual({ message: "No API key is set yet" });
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("builds today's drop, clears the lock and revalidates /", async () => {
    expect(await generateNow()).toBeNull();
    expect(buildDrop).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(await getStore().get(KEYS.building(israelDate()))).toBeNull();
  });

  it("does not start a second build while one is in flight, but still revalidates", async () => {
    await getStore().set(KEYS.building(israelDate()), Date.now());
    const result = await generateNow();
    expect(result?.message).toMatch(/already building/i);
    expect(buildDrop).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/");
    await getStore().set(KEYS.building(israelDate()), null);
  });

  it("turns a build failure into a message and releases the lock", async () => {
    buildDrop.mockRejectedValue(new Error("disk full"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await generateNow()).toEqual({ message: "Couldn't build the drop: disk full" });
    expect(await getStore().get(KEYS.building(israelDate()))).toBeNull();
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("does not build once today's drop has been retried the maximum number of times", async () => {
    await getStore().set(KEYS.buildRuns(israelDate()), 4);
    expect(await generateNow()).toEqual({
      message: "Today's drop has been retried the maximum number of times. It will try again tomorrow.",
    });
    expect(buildDrop).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
});
