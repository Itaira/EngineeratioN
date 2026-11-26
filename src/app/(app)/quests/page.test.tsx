import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/app/actions/quests", () => ({ setQuestStatusAction: vi.fn() }));

const { default: QuestsPage } = await import("./page");
const { setQuestStatus } = await import("@/lib/quests/service");
const { SEED_QUESTS } = await import("@/data/quests");

beforeEach(() => {
  store = new MemoryStore();
});

describe("quests page", () => {
  it("lists the quests with their stored status and the done quest's resume line", async () => {
    await setQuestStatus(store, "seed/git-basics", "done");
    render(await QuestsPage());
    expect(screen.getByRole("button", { name: /הושלם 1/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: new RegExp(`לביצוע ${SEED_QUESTS.length - 1}`) })).toBeInTheDocument();
    expect(screen.getByText(SEED_QUESTS[0].resumeBullet)).toBeInTheDocument();
  });
});
