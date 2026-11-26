import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/app/actions/map", () => ({ requestTopicAction: vi.fn() }));

const { default: MapPage } = await import("./page");
const { markTopicServed, completeLesson, requestTopic } = await import("@/lib/progress/service");

beforeEach(() => {
  store = new MemoryStore();
});

describe("map page", () => {
  it("lights the topics from stored progress and marks the stored request", async () => {
    await markTopicServed(store, "circuits-linear-systems/circuit-laws", "2026-11-20");
    await completeLesson(store, { date: "2026-11-20", section: "spark", today: "2026-11-20" });
    await requestTopic(store, "circuits-linear-systems/stability");
    render(await MapPage());
    expect(screen.getByText(/מתוך 395 נושאים נדלקו/)).toHaveTextContent("1 מתוך 395 נושאים נדלקו");
    const circuits = screen.getByRole("region", { name: "מעגלים ומערכות ליניאריות" });
    expect(within(circuits).getByText("1 / 12")).toBeInTheDocument();
    expect(within(circuits).getByRole("link", { name: /חוק אוהם וחוקי קירכהוף/ })).toHaveAttribute("href", "/lesson/2026-11-20/spark");
    expect(within(circuits).getByRole("button", { name: /יציבות ותכנון לפי בודה/ })).toHaveAttribute("data-state", "requested");
  });
});
