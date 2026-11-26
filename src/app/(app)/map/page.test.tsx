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
    expect(screen.getByText(/of 395 topics lit/)).toHaveTextContent("1 of 395 topics lit");
    const circuits = screen.getByRole("region", { name: "Circuits and Linear Systems" });
    expect(within(circuits).getByText("1 / 12")).toBeInTheDocument();
    expect(within(circuits).getByRole("link", { name: /Ohm and Kirchhoff/ })).toHaveAttribute("href", "/lesson/2026-11-20/spark");
    expect(within(circuits).getByRole("button", { name: /Stability and Bode synthesis/ })).toHaveAttribute("data-state", "requested");
  });
});
