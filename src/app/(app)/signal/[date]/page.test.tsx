import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
const complete = vi.fn().mockResolvedValue({ streak: 1 });
vi.mock("@/app/actions/lessons", () => ({ completeLessonAction: (...a: unknown[]) => complete(...a) }));

const { default: SignalPage } = await import("./page");
const open = (date: string) => SignalPage({ params: Promise.resolve({ date }), searchParams: Promise.resolve({}) });
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

beforeEach(async () => {
  store = new MemoryStore();
  complete.mockClear();
  await store.set(KEYS.drop("2026-11-26"), sampleDrop);
});

describe("signal page", () => {
  it("shows five story cards with tag, what, why and a safe external link", async () => {
    render(await open("2026-11-26"));
    expect(screen.getAllByRole("article")).toHaveLength(5);
    expect(screen.getByText("New AI accelerator doubles efficiency per watt")).toBeInTheDocument();
    expect(screen.getByText("שבבים")).toBeInTheDocument();
    expect(screen.getByText(/does about twice the work/)).toBeInTheDocument();
    expect(screen.getByText(/decide how fast AI can grow/)).toBeInTheDocument();
    const link = screen.getAllByRole("link", { name: /לקריאה ב-Sample Wire/ })[0];
    expect(link).toHaveAttribute("href", "https://example.com/news/ai-accelerator-efficiency");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("completes the signal section once the page is shown, not while rendering on the server", async () => {
    const tree = await open("2026-11-26");
    expect(complete).not.toHaveBeenCalled();
    render(tree);
    await waitFor(() => expect(complete).toHaveBeenCalledTimes(1));
    expect(complete).toHaveBeenCalledWith("2026-11-26", "signal");
  });

  it.each([["an unknown date", "2026-11-20"], ["a malformed date", "../x"]])("is not found for %s", async (_, date) => {
    await expect(open(date)).rejects.toMatchObject(NOT_FOUND);
  });

  it("is not found when the signal section failed", async () => {
    await store.set(KEYS.drop("2026-11-26"), { ...sampleDrop, signal: { status: "failed", error: "x" } });
    await expect(open("2026-11-26")).rejects.toMatchObject(NOT_FOUND);
  });
});
