import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import type { Streak } from "@/lib/progress/types";
// The Hebrew sample drop: what Today shows now.
import { sampleDropHe as sampleDrop } from "@/test/fixtures/sample-drop-he";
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
    expect(screen.getByRole("link", { name: /סכום של סינוסים/ })).toHaveAttribute("href", "/lesson/2026-11-26/spark");
    expect(screen.getByText("12 ימים ברצף")).toBeInTheDocument();
  });

  it("names the day in Hebrew in the Spark's eyebrow", () => {
    view();
    expect(screen.getByRole("link", { name: /סכום של סינוסים/ })).toHaveTextContent(/^יום חמישי · ניצוץ · אנליזה הרמונית/);
  });

  it("shows the Spark course label, minutes and card count", () => {
    view();
    const spark = screen.getByRole("link", { name: /סכום של סינוסים/ });
    expect(within(spark).getByText("אנליזה הרמונית")).toBeInTheDocument();
    expect(within(spark).getByText("4 דק׳ · 8 כרטיסים")).toBeInTheDocument();
  });

  it("marks a completed section with a check, and only that one", () => {
    view({ completed: ["2026-11-26:spark", "2026-11-25:wider"] });
    expect(within(screen.getByRole("link", { name: /סכום של סינוסים/ })).getByLabelText("הושלם")).toBeInTheDocument();
    expect(within(screen.getByRole("link", { name: /שמאכיל חצי מאיתנו/ })).queryByLabelText("הושלם")).toBeNull();
  });

  it("links every grid tile to its page with its contents", () => {
    view();
    const wider = screen.getByRole("link", { name: /שמאכיל חצי מאיתנו/ });
    expect(wider).toHaveAttribute("href", "/lesson/2026-11-26/wider");
    expect(within(wider).getByText("היסטוריה")).toBeInTheDocument();

    const signal = screen.getByRole("link", { name: /5 כתבות/ });
    expect(signal).toHaveAttribute("href", "/signal/2026-11-26");
    expect(within(signal).getByText("שבבים · בינה מלאכותית · אנרגיה")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /הבעיה של היום: החממה הצמאה/ })).toHaveAttribute(
      "href",
      "/founder/2026-11-26",
    );
    expect(screen.getByRole("link", { name: /פענחו אות עם לוגיק אנלייזר זול/ })).toHaveAttribute(
      "href",
      "/quests",
    );
    expect(screen.getByRole("link", { name: /חבילות קודמות/ })).toHaveAttribute("href", "/archive");
    expect(screen.getByRole("link", { name: "הגדרות" })).toHaveAttribute("href", "/settings");
  });

  it("names a teardown by its company and falls back to 'Your quests' without a quest", () => {
    if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
    const teardown: Drop["founder"] = {
      status: "ok",
      data: { kind: "teardown", company: "ASML", lesson: { ...sampleDrop.spark.data, section: "founder", label: "ASML" } },
    };
    view({ drop: { ...sampleDrop, founder: teardown, quest: null } });
    expect(screen.getByRole("link", { name: /פירוק חברה: ASML/ })).toHaveAttribute("href", "/founder/2026-11-26");
    expect(screen.getByRole("link", { name: /המשימות שלך/ })).toHaveAttribute("href", "/quests");
  });

  it("counts the real stories and shows at most three distinct tags", () => {
    if (sampleDrop.signal.status !== "ok") throw new Error("fixture");
    const [a, b] = sampleDrop.signal.data.stories;
    const stories = [a, { ...a, title: "x" }, b];
    view({ drop: { ...sampleDrop, signal: { status: "ok", data: { stories } } } });
    const signal = screen.getByRole("link", { name: /3 כתבות/ });
    expect(within(signal).getByText("שבבים · בינה מלאכותית")).toBeInTheDocument();
  });

  it("shows a failed section as unavailable and not a link", () => {
    view({ drop: { ...sampleDrop, signal: { status: "failed", error: "x" } } });
    expect(screen.getByText("לא זמין היום")).toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/signal/2026-11-26");
    expect(hrefs).toContain("/lesson/2026-11-26/spark");
    expect(screen.queryByRole("link", { name: /לא זמין/ })).toBeNull();
  });

  it("says '1 day' for one, and invites a start at zero", () => {
    const { unmount } = view({ streak: { ...s, current: 1 } });
    expect(screen.getByText("יום אחד ברצף")).toBeInTheDocument();
    unmount();
    view({ streak: { ...s, current: 0 } });
    expect(screen.getByText("מתחילים רצף")).toBeInTheDocument();
    expect(screen.queryByText("0 ימים ברצף")).toBeNull();
  });

  it("offers Generate now over a stale drop, and keeps the stale drop's links", () => {
    view({ today: "2026-11-27", completed: ["2026-11-26:spark"] });
    expect(screen.getByText(/החבילה של היום עוד לא מוכנה/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /לבנות עכשיו/ })).toBeInTheDocument();
    const spark = screen.getByRole("link", { name: /סכום של סינוסים/ });
    expect(spark).toHaveAttribute("href", "/lesson/2026-11-26/spark");
    expect(within(spark).getByLabelText("הושלם")).toBeInTheDocument();
  });

  it("offers Generate now when there is no drop at all", () => {
    view({ drop: null, today: "2026-11-27" });
    expect(screen.getByText(/החבילה של היום עוד לא מוכנה/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /לבנות עכשיו/ })).toBeInTheDocument();
  });

  it("does not offer Generate now when today's drop is there", () => {
    view();
    expect(screen.queryByRole("button", { name: /לבנות עכשיו/ })).toBeNull();
  });

  it("disables the button while generating and shows the action's message", async () => {
    let finish!: (r: { message: string } | null) => void;
    const generate = vi.fn(() => new Promise<{ message: string } | null>((r) => (finish = r)));
    view({ drop: null, generate });
    await userEvent.click(screen.getByRole("button", { name: /לבנות עכשיו/ }));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /בונים את החבילה/ })).toBeDisabled();
    await act(async () => finish({ message: "עדיין לא הוגדר מפתח API" }));
    expect(screen.getByText("עדיין לא הוגדר מפתח API")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /לבנות עכשיו/ })).toBeEnabled();
  });

  it("offers a compact Try again when a section of today's drop failed, with the same pending behaviour", async () => {
    let finish!: (r: { message: string } | null) => void;
    const generate = vi.fn(() => new Promise<{ message: string } | null>((r) => (finish = r)));
    view({ drop: { ...sampleDrop, wider: { status: "failed", error: "x" } }, generate });
    expect(screen.getByText(/חלק מהחבילה של היום לא נבנה/)).toBeInTheDocument();
    expect(screen.queryByText(/החבילה של היום עוד לא מוכנה/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /לנסות שוב/ }));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /בונים את החבילה/ })).toBeDisabled();
    await act(async () => finish({ message: "החבילה של היום כבר בבנייה. היא תופיע כאן כשתסתיים." }));
    expect(screen.getByText(/כבר בבנייה/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /לנסות שוב/ })).toBeEnabled();
    // Spark is fine, so no stand-in lesson is offered.
    expect(screen.queryByText(/בינתיים/)).toBeNull();
  });

  it("offers Try again when every section failed", () => {
    const failed = { status: "failed" as const, error: "x" };
    view({ drop: { ...sampleDrop, spark: failed, wider: failed, signal: failed, founder: failed } });
    expect(screen.getByRole("button", { name: /לנסות שוב/ })).toBeInTheDocument();
  });

  it("links the latest earlier lesson when Spark failed", () => {
    view({
      drop: { ...sampleDrop, spark: { status: "failed", error: "x" } },
      meanwhile: { date: "2026-11-24", title: "למה קטבים מצלצלים" },
    });
    expect(screen.getByRole("link", { name: /בינתיים: למה קטבים מצלצלים/ })).toHaveAttribute(
      "href",
      "/lesson/2026-11-24/spark",
    );
  });

  it("shows no meanwhile link without an earlier lesson, and no repair control when nothing failed", () => {
    const { unmount } = view({ drop: { ...sampleDrop, spark: { status: "failed", error: "x" } }, meanwhile: null });
    expect(screen.getByRole("button", { name: /לנסות שוב/ })).toBeInTheDocument();
    expect(screen.queryByText(/בינתיים/)).toBeNull();
    unmount();
    view({ meanwhile: { date: "2026-11-24", title: "למה קטבים מצלצלים" } });
    expect(screen.queryByRole("button", { name: /לנסות שוב/ })).toBeNull();
    expect(screen.queryByText(/בינתיים/)).toBeNull();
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
