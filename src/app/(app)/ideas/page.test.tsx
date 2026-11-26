import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/app/actions/ideas", () => ({ createIdeaAction: vi.fn(), updateIdeaAction: vi.fn(), deleteIdeaAction: vi.fn(), stressTestIdea: vi.fn() }));

const { default: IdeasPage } = await import("./page");
const { addFeedback, addIdea } = await import("@/lib/ideas/service");

beforeEach(() => {
  store = new MemoryStore();
});

describe("ideas page", () => {
  it("lists stored ideas newest first with their feedback", async () => {
    await addIdea(store, { title: "Older", body: "", source: "manual", now: new Date("2026-11-25T08:00:00Z") });
    const newer = await addIdea(store, { title: "Newer", body: "", source: "founder", now: new Date("2026-11-26T08:00:00Z") });
    await addFeedback(store, newer.id, "Who pays?", new Date("2026-11-26T09:00:00Z"));
    render(await IdeasPage());
    expect(screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual(["Newer", "Older"]);
    expect(screen.getByText("Who pays?")).toBeInTheDocument();
  });
});
