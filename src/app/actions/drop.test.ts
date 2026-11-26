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

const { generateNow, rewriteToday } = await import("./drop");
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
    expect(await generateNow()).toEqual({ message: "עדיין לא הוגדר מפתח API" });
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
    expect(result?.message).toMatch(/כבר בבנייה/);
    expect(buildDrop).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/");
    await getStore().set(KEYS.building(israelDate()), null);
  });

  it("turns a build failure into a short Hebrew message (the reason only in the log) and releases the lock", async () => {
    buildDrop.mockRejectedValue(new Error("disk full"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await generateNow()).toEqual({ message: "החבילה לא נבנתה הפעם. נסו שוב בעוד כמה דקות." });
    expect(log).toHaveBeenCalledWith("generateNow failed", expect.objectContaining({ message: "disk full" }));
    expect(await getStore().get(KEYS.building(israelDate()))).toBeNull();
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("does not build once today's drop has been retried the maximum number of times", async () => {
    await getStore().set(KEYS.buildRuns(israelDate()), 4);
    expect(await generateNow()).toEqual({
      message: "ניסינו לבנות את החבילה של היום את המספר המרבי של פעמים. ננסה שוב מחר.",
    });
    expect(buildDrop).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
});

describe("rewriteToday", () => {
  it("checks the session before anything else", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(rewriteToday()).rejects.toThrow("unauthorized");
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("returns a plain message without an API key and builds nothing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await rewriteToday()).toEqual({ message: "עדיין לא הוגדר מפתח API" });
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("builds with force, clears the lock and revalidates /", async () => {
    expect(await rewriteToday()).toBeNull();
    expect(buildDrop).toHaveBeenCalledTimes(1);
    expect(buildDrop.mock.calls[0][0]).toMatchObject({ force: true });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(await getStore().get(KEYS.building(israelDate()))).toBeNull();
  });

  it("a plain Generate now still builds without force", async () => {
    expect(await generateNow()).toBeNull();
    expect(buildDrop.mock.calls[0][0].force).toBeFalsy();
  });

  it("counts toward the four-a-day cap: the fifth run, forced or not, builds nothing", async () => {
    expect(await generateNow()).toBeNull();
    for (let i = 0; i < 3; i++) expect(await rewriteToday()).toBeNull();
    expect(buildDrop).toHaveBeenCalledTimes(4);
    expect(await rewriteToday()).toEqual({
      message: "ניסינו לבנות את החבילה של היום את המספר המרבי של פעמים. ננסה שוב מחר.",
    });
    expect(buildDrop).toHaveBeenCalledTimes(4);
    expect(revalidatePath).toHaveBeenLastCalledWith("/");
  });

  it("does not start while another build of today holds the lock", async () => {
    await getStore().set(KEYS.building(israelDate()), Date.now());
    const result = await rewriteToday();
    expect(result?.message).toMatch(/כבר בבנייה/);
    expect(buildDrop).not.toHaveBeenCalled();
    await getStore().set(KEYS.building(israelDate()), null);
  });

  it("turns a build failure into a Hebrew message and releases the lock", async () => {
    buildDrop.mockRejectedValue(new Error("disk full"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await rewriteToday()).toEqual({ message: "החבילה לא נבנתה הפעם. נסו שוב בעוד כמה דקות." });
    expect(await getStore().get(KEYS.building(israelDate()))).toBeNull();
  });
});

