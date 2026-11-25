import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({
  ...(await orig<typeof import("@/lib/store")>()),
  getStore: () => store,
}));

const { default: ArchivePage } = await import("./page");

beforeEach(() => {
  store = new MemoryStore();
});

describe("Archive", () => {
  it("shows an empty state with no drops", async () => {
    render(await ArchivePage());
    expect(screen.getByText("No drops yet")).toBeInTheDocument();
  });

  it("lists drops newest first with both titles, each linking to its Spark lesson", async () => {
    await store.set(KEYS.drop("2026-11-24"), { ...sampleDrop, date: "2026-11-24", wider: { status: "failed", error: "x" } });
    await store.set(KEYS.drop("2026-11-26"), sampleDrop);
    render(await ArchivePage());
    const links = screen.getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("/lesson/"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/lesson/2026-11-26/spark", "/lesson/2026-11-24/spark"]);
    expect(within(links[0]).getByText("Every wave is a stack of sines")).toBeInTheDocument();
    expect(within(links[0]).getByText("The air that feeds half of us")).toBeInTheDocument();
    expect(within(links[1]).getByText("Tue")).toBeInTheDocument();
    expect(within(links[1]).getByText("Unavailable")).toBeInTheDocument();
  });
});
