// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
const requireSession = vi.fn();
const revalidatePath = vi.fn();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/lib/auth/require-session", () => ({ requireSession: () => requireSession() }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidatePath(...a) }));

const { setQuestStatusAction } = await import("./quests");
const { listQuests } = await import("@/lib/quests/service");

beforeEach(() => {
  store = new MemoryStore();
  requireSession.mockReset().mockResolvedValue(undefined);
  revalidatePath.mockReset();
});

describe("setQuestStatusAction", () => {
  it("stores the status and revalidates /quests", async () => {
    await setQuestStatusAction("seed/git-basics", "doing");
    expect((await listQuests(store)).find((q) => q.id === "seed/git-basics")?.status).toBe("doing");
    expect(revalidatePath).toHaveBeenCalledWith("/quests");
  });

  it("checks the session first", async () => {
    requireSession.mockRejectedValue(new Error("unauthorized"));
    await expect(setQuestStatusAction("seed/git-basics", "done")).rejects.toThrow("unauthorized");
    expect((await listQuests(store)).find((q) => q.id === "seed/git-basics")?.status).toBe("todo");
  });

  it.each([
    ["an unknown id", "seed/nope", "done"],
    ["a status outside the three", "seed/git-basics", "finished"],
    ["a non-string id", 4, "done"],
  ])("rejects %s", async (_, id, status) => {
    await expect(setQuestStatusAction(id as never, status as never)).rejects.toThrow();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
