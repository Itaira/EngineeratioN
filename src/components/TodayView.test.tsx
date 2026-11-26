import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import type { Streak } from "@/lib/progress/types";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { warmTodaysPages } from "@/lib/pwa/client";
import { TodayView } from "./TodayView";

vi.mock("@/lib/pwa/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pwa/client")>()),
  warmTodaysPages: vi.fn(async () => {}),
}));

const s: Streak = { current: 12, best: 12, lastActive: "2026-11-25", freezeWeek: null };
const noop = async () => null;

function view(over: Partial<Parameters<typeof TodayView>[0]> = {}) {
  return render(
    <TodayView drop={sampleDrop} today="2026-11-26" streak={s} completed={[]} generate={noop} {...over} />,
  );
}

describe("TodayView", () => {
  it("links the Spark tile to its lesson and shows the streak", () => {
    view({ completed: ["2026-11-26:spark"] });
    // The brief's draft used /fourier/i; the sample Spark lesson is titled "Every wave is a stack of sines".
    expect(screen.getByRole("link", { name: /stack of sines/i })).toHaveAttribute("href", "/lesson/2026-11-26/spark");
    expect(screen.getByText("12 days")).toBeInTheDocument();
  });

  it("shows the Spark course label, minutes and card count", () => {
    view();
    const spark = screen.getByRole("link", { name: /stack of sines/i });
    expect(within(spark).getByText("Harmonic Analysis")).toBeInTheDocument();
    expect(within(spark).getByText("4 min · 8 cards")).toBeInTheDocument();
  });

  it("marks a completed section with a check, and only that one", () => {
    view({ completed: ["2026-11-26:spark", "2026-11-25:wider"] });
    expect(within(screen.getByRole("link", { name: /stack of sines/i })).getByLabelText("Done")).toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /feeds half of us/i })).queryByLabelText("Done")).toBeNull();
  });

  it("links every grid tile to its page with its contents", () => {
    view();
    const wider = screen.getByRole("link", { name: /feeds half of us/i });
    expect(wider).toHaveAttribute("href", "/lesson/2026-11-26/wider");
    expect(within(wider).getByText("History")).toBeInTheDocument();

    const signal = screen.getByRole("link", { name: /5 stories/i });
    expect(signal).toHaveAttribute("href", "/signal/2026-11-26");
    expect(within(signal).getByText("Chips · AI · Energy")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /today's problem: the thirsty greenhouse/i })).toHaveAttribute(
      "href",
      "/founder/2026-11-26",
    );
    expect(screen.getByRole("link", { name: /decode a signal with a cheap logic analyzer/i })).toHaveAttribute(
      "href",
      "/quests",
    );
    expect(screen.getByRole("link", { name: /past drops/i })).toHaveAttribute("href", "/archive");
    expect(screen.getByRole("link", { name: /settings/i })).toHaveAttribute("href", "/settings");
  });

  it("names a teardown by its company and falls back to 'Your quests' without a quest", () => {
    if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
    const teardown: Drop["founder"] = {
      status: "ok",
      data: { kind: "teardown", company: "ASML", lesson: { ...sampleDrop.spark.data, section: "founder", label: "ASML" } },
    };
    view({ drop: { ...sampleDrop, founder: teardown, quest: null } });
    expect(screen.getByRole("link", { name: /company teardown: asml/i })).toHaveAttribute("href", "/founder/2026-11-26");
    expect(screen.getByRole("link", { name: /your quests/i })).toHaveAttribute("href", "/quests");
  });

  it("counts the real stories and shows at most three distinct tags", () => {
    if (sampleDrop.signal.status !== "ok") throw new Error("fixture");
    const [a, b] = sampleDrop.signal.data.stories;
    const stories = [a, { ...a, title: "x" }, b];
    view({ drop: { ...sampleDrop, signal: { status: "ok", data: { stories } } } });
    const signal = screen.getByRole("link", { name: /3 stories/i });
    expect(within(signal).getByText("Chips · AI")).toBeInTheDocument();
  });

  it("shows a failed section as unavailable and not a link", () => {
    view({ drop: { ...sampleDrop, signal: { status: "failed", error: "x" } } });
    expect(screen.getByText("Unavailable today")).toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/signal/2026-11-26");
    expect(hrefs).toContain("/lesson/2026-11-26/spark");
    expect(screen.queryByRole("link", { name: /unavailable/i })).toBeNull();
  });

  it("says '1 day' for one, and invites a start at zero", () => {
    const { unmount } = view({ streak: { ...s, current: 1 } });
    expect(screen.getByText("1 day")).toBeInTheDocument();
    unmount();
    view({ streak: { ...s, current: 0 } });
    expect(screen.getByText("Start your streak")).toBeInTheDocument();
    expect(screen.queryByText("0 days")).toBeNull();
  });

  it("offers Generate now over a stale drop, and keeps the stale drop's links", () => {
    view({ today: "2026-11-27", completed: ["2026-11-26:spark"] });
    expect(screen.getByText(/today's drop isn't ready/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate now/i })).toBeInTheDocument();
    const spark = screen.getByRole("link", { name: /stack of sines/i });
    expect(spark).toHaveAttribute("href", "/lesson/2026-11-26/spark");
    expect(within(spark).getByLabelText("Done")).toBeInTheDocument();
  });

  it("offers Generate now when there is no drop at all", () => {
    view({ drop: null, today: "2026-11-27" });
    expect(screen.getByText(/today's drop isn't ready/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate now/i })).toBeInTheDocument();
  });

  it("does not offer Generate now when today's drop is there", () => {
    view();
    expect(screen.queryByRole("button", { name: /generate now/i })).toBeNull();
  });

  it("disables the button while generating and shows the action's message", async () => {
    let finish!: (r: { message: string } | null) => void;
    const generate = vi.fn(() => new Promise<{ message: string } | null>((r) => (finish = r)));
    view({ drop: null, generate });
    await userEvent.click(screen.getByRole("button", { name: /generate now/i }));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
    await act(async () => finish({ message: "No API key is set yet" }));
    expect(screen.getByText("No API key is set yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /generate now/i })).toBeEnabled();
  });

  it("offers a compact Try again when a section of today's drop failed, with the same pending behaviour", async () => {
    let finish!: (r: { message: string } | null) => void;
    const generate = vi.fn(() => new Promise<{ message: string } | null>((r) => (finish = r)));
    view({ drop: { ...sampleDrop, wider: { status: "failed", error: "x" } }, generate });
    expect(screen.getByText(/some of today's drop didn't build/i)).toBeInTheDocument();
    expect(screen.queryByText(/today's drop isn't ready/i)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
    await act(async () => finish({ message: "Already building today's drop. It will appear here when it's done." }));
    expect(screen.getByText(/already building today's drop/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeEnabled();
    // Spark is fine, so no stand-in lesson is offered.
    expect(screen.queryByText(/meanwhile/i)).toBeNull();
  });

  it("offers Try again when every section failed", () => {
    const failed = { status: "failed" as const, error: "x" };
    view({ drop: { ...sampleDrop, spark: failed, wider: failed, signal: failed, founder: failed } });
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("links the latest earlier lesson when Spark failed", () => {
    view({
      drop: { ...sampleDrop, spark: { status: "failed", error: "x" } },
      meanwhile: { date: "2026-11-24", title: "Why poles ring" },
    });
    expect(screen.getByRole("link", { name: /meanwhile: why poles ring/i })).toHaveAttribute(
      "href",
      "/lesson/2026-11-24/spark",
    );
  });

  it("shows no meanwhile link without an earlier lesson, and no repair control when nothing failed", () => {
    const { unmount } = view({ drop: { ...sampleDrop, spark: { status: "failed", error: "x" } }, meanwhile: null });
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.queryByText(/meanwhile/i)).toBeNull();
    unmount();
    view({ meanwhile: { date: "2026-11-24", title: "Why poles ring" } });
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
    expect(screen.queryByText(/meanwhile/i)).toBeNull();
  });

  it("asks the worker to save today's pages, and not for an older drop", () => {
    vi.mocked(warmTodaysPages).mockClear();
    const { unmount } = view();
    expect(warmTodaysPages).toHaveBeenCalledWith("2026-11-26", [
      "/lesson/2026-11-26/spark",
      "/lesson/2026-11-26/wider",
      "/signal/2026-11-26",
      "/founder/2026-11-26",
    ]);
    unmount();
    vi.mocked(warmTodaysPages).mockClear();
    view({ today: "2026-11-27" });
    expect(warmTodaysPages).not.toHaveBeenCalled();
  });
});
