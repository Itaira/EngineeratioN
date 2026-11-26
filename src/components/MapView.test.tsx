import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { COURSES } from "@/lib/curriculum";
import { DEFAULT_COURSE_IDS, type Progress } from "@/lib/progress/types";
import { MapView, mapGroups } from "./MapView";

const topics: Progress["topics"] = {
  "circuits-linear-systems/circuit-laws": { dropDate: "2026-11-20", done: true },
  "circuits-linear-systems/dc-analysis": { dropDate: "2026-11-21", done: false },
};

function view(over: Partial<Parameters<typeof MapView>[0]> = {}) {
  const onRequest = vi.fn().mockResolvedValue(undefined);
  render(<MapView courses={COURSES} topics={topics} currentCourseIds={DEFAULT_COURSE_IDS} onRequest={onRequest} {...over} />);
  return { onRequest, user: userEvent.setup() };
}

const cluster = (name: string) => screen.getByRole("region", { name });

describe("MapView", () => {
  it("links a done topic to its lesson", () => {
    view();
    expect(screen.getByRole("link", { name: /מהו מעגל: חוק אוהם וחוקי קירכהוף/ })).toHaveAttribute("href", "/lesson/2026-11-20/spark");
  });

  it("links a served but unfinished topic to its lesson too, and marks it half-lit", () => {
    view();
    const link = screen.getByRole("link", { name: /ניתוח במתח ישר/ });
    expect(link).toHaveAttribute("href", "/lesson/2026-11-21/spark");
    expect(link).toHaveAttribute("data-state", "half");
    expect(link).toHaveAccessibleName(/התחיל/);
  });

  it("opens a sheet for a dim topic, and Teach me this tomorrow calls onRequest with its id", async () => {
    const { onRequest, user } = view();
    await user.click(screen.getByRole("button", { name: /דיאגרמות בודה/ }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("מעגלים ומערכות ליניאריות")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "ללמוד את זה מחר" }));
    expect(onRequest).toHaveBeenCalledWith("circuits-linear-systems/bode-frequency-response");
    expect(await within(sheet).findByRole("status")).toHaveTextContent(/הניצוץ הבא/);
  });

  it("marks the requested topic on the map after a request", async () => {
    const { user } = view();
    const dot = screen.getByRole("button", { name: /דיאגרמות בודה/ });
    await user.click(dot);
    await user.click(screen.getByRole("button", { name: "ללמוד את זה מחר" }));
    await screen.findByRole("status");
    expect(dot).toHaveAttribute("data-state", "requested");
    expect(dot).toHaveAccessibleName(/מבוקש/);
  });

  it("shows a stored request as requested, with no second request offered", async () => {
    const { user } = view({ requestedTopicId: "circuits-linear-systems/stability" });
    const dot = screen.getByRole("button", { name: /יציבות ותכנון לפי בודה/ });
    expect(dot).toHaveAttribute("data-state", "requested");
    await user.click(dot);
    expect(within(screen.getByRole("dialog")).queryByRole("button", { name: "ללמוד את זה מחר" })).toBeNull();
    expect(within(screen.getByRole("dialog")).getByText(/הניצוץ הבא/)).toBeInTheDocument();
  });

  it("says so when the request fails, and keeps the button", async () => {
    const { user } = view({ onRequest: vi.fn().mockRejectedValue(new Error("boom")) });
    await user.click(screen.getByRole("button", { name: /דיאגרמות בודה/ }));
    await user.click(screen.getByRole("button", { name: "ללמוד את זה מחר" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/לא נשלחה/);
    expect(screen.getByRole("button", { name: "ללמוד את זה מחר" })).toBeEnabled();
  });

  it("closes the sheet with its close button and with Escape", async () => {
    const { user } = view();
    await user.click(screen.getByRole("button", { name: /דיאגרמות בודה/ }));
    await user.click(screen.getByRole("button", { name: "סגירה" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: /דיאגרמות בודה/ }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows each cluster's done / total and the overall count", () => {
    view();
    expect(within(cluster("מעגלים ומערכות ליניאריות")).getByText("1 / 12")).toBeInTheDocument();
    expect(within(cluster("אנליזה הרמונית")).getByText("0 / 11")).toBeInTheDocument();
    expect(screen.getByText(/מתוך 395 נושאים נדלקו/)).toHaveTextContent("1 מתוך 395 נושאים נדלקו");
  });

  it("opens a collapsed group to show its clusters", async () => {
    const { user } = view();
    expect(screen.queryByRole("region", { name: "חדו\"א 1" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /שנה א׳/ }));
    expect(cluster("חדו\"א 1")).toBeInTheDocument();
  });
});

describe("mapGroups", () => {
  const ids = (g: ReturnType<typeof mapGroups>, name: string) => g.find((x) => x.name === name)!.courses.map((c) => c.id);

  it("splits the degree into five groups that hold every course once", () => {
    const groups = mapGroups(COURSES, DEFAULT_COURSE_IDS);
    expect(groups.map((g) => g.name)).toEqual(["הסמסטר הזה", "שנה א׳", "בהמשך", "מגמות", "כישורים לתעשייה"]);
    expect(groups.flatMap((g) => g.courses).length).toBe(COURSES.length);
    expect(ids(groups, "הסמסטר הזה")).toEqual(DEFAULT_COURSE_IDS);
    expect(ids(groups, "שנה א׳")).toContain("calculus-1");
    expect(ids(groups, "שנה א׳")).toContain("digital-logic");
    expect(ids(groups, "בהמשך")).toContain("physics-lab");
    expect(ids(groups, "בהמשך")).toContain("signals-systems");
    expect(ids(groups, "מגמות")).toHaveLength(10);
    expect(ids(groups, "כישורים לתעשייה")).toHaveLength(10);
  });

  it("treats every mandatory course as coming up when no course is current", () => {
    const groups = mapGroups(COURSES, []);
    expect(ids(groups, "שנה א׳")).toEqual([]);
    expect(ids(groups, "בהמשך")).toContain("calculus-1");
  });
});
