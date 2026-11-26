import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { completeLesson } from "@/lib/progress/service";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));

const { default: ArchiveDayPage } = await import("./page");
const open = (date: string) => ArchiveDayPage({ params: Promise.resolve({ date }), searchParams: Promise.resolve({}) });
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
const DAY = "2026-11-24";

beforeEach(async () => {
  store = new MemoryStore();
  await store.set(KEYS.drop(DAY), { ...sampleDrop, date: DAY });
});

describe("archive day page", () => {
  it("shows that day's tiles, each linking to its section, with checks for finished ones", async () => {
    await completeLesson(store, { date: DAY, section: "wider", today: DAY });
    render(await open(DAY));
    expect(screen.getByRole("heading", { level: 1, name: "יום ג׳, 24 בנוב׳" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /stack of sines/i })).toHaveAttribute("href", `/lesson/${DAY}/spark`);
    const wider = screen.getByRole("link", { name: /feeds half of us/i });
    expect(wider).toHaveAttribute("href", `/lesson/${DAY}/wider`);
    expect(within(wider).getByLabelText("הושלם")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /5 כתבות/ })).toHaveAttribute("href", `/signal/${DAY}`);
    expect(screen.getByRole("link", { name: /thirsty greenhouse/i })).toHaveAttribute("href", `/founder/${DAY}`);
    expect(screen.getByRole("link", { name: "חזרה לחבילות הקודמות" })).toHaveAttribute("href", "/archive");
  });

  it("has no streak, no generate or repair controls, even when a section failed", async () => {
    await store.set(KEYS.drop(DAY), { ...sampleDrop, date: DAY, spark: { status: "failed", error: "x" } });
    render(await open(DAY));
    expect(screen.getByText("לא זמין היום")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText("מתחילים רצף")).toBeNull();
    expect(screen.queryByText(/ימים ברצף|יום אחד ברצף/)).toBeNull();
    expect(screen.queryByText(/לא נבנה|עוד לא מוכנה/)).toBeNull();
    expect(screen.getByRole("link", { name: /feeds half of us/i })).toBeInTheDocument();
  });

  it.each([["an unknown date", "2026-11-20"], ["a malformed date", "../x"], ["an impossible date", "2026-02-31"]])(
    "is not found for %s",
    async (_, date) => {
      await expect(open(date)).rejects.toMatchObject(NOT_FOUND);
    },
  );
});
