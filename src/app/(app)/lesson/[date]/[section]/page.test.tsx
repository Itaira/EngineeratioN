import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({
  ...(await orig<typeof import("@/lib/store")>()),
  getStore: () => store,
}));
// The real actions import next/headers through requireSession; the page only binds them.
vi.mock("@/app/actions/lessons", () => ({
  completeLessonAction: vi.fn(),
  flagCardAction: vi.fn(),
}));

const { default: LessonPage } = await import("./page");

const open = (date: string, section: string) => LessonPage({ params: Promise.resolve({ date, section }), searchParams: Promise.resolve({}) });
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

beforeEach(async () => {
  store = new MemoryStore();
  await store.set(KEYS.drop("2026-11-26"), sampleDrop);
});

describe("lesson page", () => {
  it("plays the Spark and the Wider World lessons", async () => {
    const { unmount } = render(await open("2026-11-26", "spark"));
    expect(screen.getByText(/stack of smooth sine waves/)).toBeInTheDocument();
    unmount();
    render(await open("2026-11-26", "wider"));
    expect(screen.getByText(/pulled out of thin air/)).toBeInTheDocument();
  });

  it("serves a founder teardown at /founder", async () => {
    if (sampleDrop.wider.status !== "ok") throw new Error("fixture");
    const teardown: Drop = {
      ...sampleDrop,
      founder: { status: "ok", data: { kind: "teardown", company: "Mobileye", lesson: { ...sampleDrop.wider.data, section: "founder" } } },
    };
    await store.set(KEYS.drop("2026-11-26"), teardown);
    render(await open("2026-11-26", "founder"));
    expect(screen.getByText(/pulled out of thin air/)).toBeInTheDocument();
  });

  it.each([
    ["an unknown date", "2026-11-20", "spark"],
    ["a malformed date", "../progress", "spark"],
    ["a section that is not a lesson", "2026-11-26", "signal"],
    ["an unknown section", "2026-11-26", "quests"],
    ["a founder problem (not a lesson)", "2026-11-26", "founder"],
  ])("is not found for %s", async (_, date, section) => {
    await expect(open(date, section)).rejects.toMatchObject(NOT_FOUND);
  });

  it("is not found for a failed section", async () => {
    await store.set(KEYS.drop("2026-11-26"), { ...sampleDrop, wider: { status: "failed", error: "timeout" } });
    await expect(open("2026-11-26", "wider")).rejects.toMatchObject(NOT_FOUND);
  });
});
