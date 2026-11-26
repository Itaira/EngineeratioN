import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SettingsView, type SettingsCourse } from "./SettingsView";

const course = (id: string, name: string, term: number, maxUnit: number): SettingsCourse => ({
  id,
  name,
  term,
  maxUnit,
  topics: Array.from({ length: maxUnit }, (_, i) => ({ unit: i + 1, title: `${name} topic ${i + 1}` })),
});

const COURSES = [course("calc", "Calculus 1", 1, 5), course("harm", "Harmonic Analysis", 3, 3), course("circ", "Circuits", 3, 6)];

function view(over: Partial<Parameters<typeof SettingsView>[0]> = {}) {
  const props = {
    courses: COURSES,
    currentCourseIds: ["harm", "circ"],
    markers: { harm: 2, circ: 4 },
    markerSetOn: { harm: "2026-11-20" },
    semesterStart: "2026-10-25",
    spend: { costUsd: 3.2, ceilingUsd: 15, onDemandToday: 4, dailyCap: 30 },
    dropSections: null,
    onSaveCourses: vi.fn().mockResolvedValue(undefined),
    onSaveMarkers: vi.fn().mockResolvedValue(undefined),
    onSaveSemesterStart: vi.fn().mockResolvedValue(undefined),
    onRebuild: vi.fn().mockResolvedValue({ message: null, sections: { spark: "ok", wider: "ok", signal: "failed", founder: "ok" } }),
    onRewrite: vi.fn().mockResolvedValue({ message: null, sections: { spark: "ok", wider: "ok", signal: "ok", founder: "ok" } }),
    vapidPublicKey: null,
    onSubscribePush: vi.fn().mockResolvedValue(undefined),
    onUnsubscribePush: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    ...over,
  };
  render(<SettingsView {...props} />);
  return { ...props, user: userEvent.setup() };
}

const section = (name: string) => screen.getByRole("region", { name });

describe("SettingsView", () => {
  it("ticks the current courses, grouped by term, and saves the new set", async () => {
    const { onSaveCourses, user } = view();
    const courses = section("הקורסים שלי");
    expect(within(courses).getByText("שנה א׳ · סמסטר א׳")).toBeInTheDocument();
    expect(within(courses).getByRole("checkbox", { name: "Harmonic Analysis" })).toBeChecked();
    expect(within(courses).getByRole("checkbox", { name: "Calculus 1" })).not.toBeChecked();
    await user.click(within(courses).getByRole("checkbox", { name: "Calculus 1" }));
    await user.click(within(courses).getByRole("checkbox", { name: "Harmonic Analysis" }));
    await user.click(within(courses).getByRole("button", { name: "שמירה" }));
    expect(onSaveCourses).toHaveBeenCalledWith(["calc", "circ"]);
    expect(await within(courses).findByText("נשמר")).toBeInTheDocument();
  });

  it("shows one marker slider per current course, labelled with the unit and its topics", () => {
    view();
    const where = section("איפה אני בחומר");
    const circ = within(where).getByRole("group", { name: "Circuits" });
    const slider = within(circ).getByRole("slider");
    expect(slider).toHaveAttribute("min", "1");
    expect(slider).toHaveAttribute("max", "6");
    expect(slider).toHaveValue("4");
    expect(circ).toHaveTextContent(/אני בערך כאן\s*יחידה 4/);
    expect(within(circ).getByText("Circuits topic 4")).toBeInTheDocument();
    expect(within(where).queryByRole("group", { name: "Calculus 1" })).toBeNull();
  });

  it("saves only the markers he moved", async () => {
    const { onSaveMarkers, user } = view();
    const where = section("איפה אני בחומר");
    fireEvent.change(within(within(where).getByRole("group", { name: "Circuits" })).getByRole("slider"), { target: { value: "5" } });
    expect(within(where).getByRole("group", { name: "Circuits" })).toHaveTextContent(/אני בערך כאן\s*יחידה 5/);
    expect(within(where).getByText("Circuits topic 5")).toBeInTheDocument();
    await user.click(within(where).getByRole("button", { name: "שמירה" }));
    expect(onSaveMarkers).toHaveBeenCalledWith({ circ: 5 });
    expect(await within(where).findByText("נשמר")).toBeInTheDocument();
  });

  it("says whether each marker is estimated or set by him, and when", () => {
    view();
    const where = section("איפה אני בחומר");
    const harm = within(where).getByRole("group", { name: "Harmonic Analysis" });
    expect(harm).toHaveTextContent("קבעת ביום ו׳, 20 בנוב׳");
    expect(within(harm).queryByText("הערכה")).toBeNull();
    const circ = within(where).getByRole("group", { name: "Circuits" });
    expect(within(circ).getByText("הערכה")).toBeInTheDocument();
    expect(within(circ).queryByRole("button", { name: "חזרה להערכה" })).toBeNull();
  });

  it("'Use estimate' removes a marker he set", async () => {
    const { onSaveMarkers, user } = view();
    const where = section("איפה אני בחומר");
    await user.click(within(within(where).getByRole("group", { name: "Harmonic Analysis" })).getByRole("button", { name: "חזרה להערכה" }));
    expect(onSaveMarkers).toHaveBeenCalledWith({ harm: null });
    expect(await within(where).findByText("נשמר")).toBeInTheDocument();
  });

  it("saves the semester start", async () => {
    const { onSaveSemesterStart, user } = view();
    const start = section("תחילת הסמסטר");
    const input = within(start).getByLabelText("היום הראשון של הסמסטר");
    expect(input).toHaveValue("2026-10-25");
    fireEvent.change(input, { target: { value: "2026-10-20" } });
    await user.click(within(start).getByRole("button", { name: "שמירה" }));
    expect(onSaveSemesterStart).toHaveBeenCalledWith("2026-10-20");
    expect(await within(start).findByText("נשמר")).toBeInTheDocument();
  });

  it("says when a save fails", async () => {
    const { user } = view({ onSaveSemesterStart: vi.fn().mockRejectedValue(new Error("x")) });
    await user.click(within(section("תחילת הסמסטר")).getByRole("button", { name: "שמירה" }));
    expect(await within(section("תחילת הסמסטר")).findByRole("alert")).toHaveTextContent(/השמירה נכשלה/);
  });

  it("shows this month's spend against $15 and today's on-demand count", () => {
    view();
    const spending = section("הוצאות");
    expect(spending).toHaveTextContent("$3.20 מתוך $15");
    expect(spending).toHaveTextContent("4 מתוך 30");
    expect(within(spending).getAllByRole("progressbar")).toHaveLength(2);
  });

  it("rebuilds today's drop and shows each section's status", async () => {
    const { onRebuild, user } = view({ dropSections: { spark: "ok", wider: "ok", signal: "failed", founder: "ok" } });
    const drop = section("החבילה של היום");
    expect(within(drop).getByText("תדר").closest("li")).toHaveTextContent(/לא נבנה/);
    await user.click(within(drop).getByRole("button", { name: /בניית החבילה של היום|תיקון/ }));
    expect(onRebuild).toHaveBeenCalledTimes(1);
    expect(within(drop).getByText("ניצוץ").closest("li")).toHaveTextContent(/מוכן/);
  });

  it("shows the rebuild's message", async () => {
    const { user } = view({ onRebuild: vi.fn().mockResolvedValue({ message: "עדיין לא הוגדר מפתח API", sections: null }) });
    await user.click(within(section("החבילה של היום")).getByRole("button", { name: /בניית החבילה של היום/ }));
    expect(await within(section("החבילה של היום")).findByText("עדיין לא הוגדר מפתח API")).toBeInTheDocument();
  });

  it("rewrites today's drop only on a second tap, then shows each section's status", async () => {
    const { onRewrite, onRebuild, user } = view({ dropSections: { spark: "ok", wider: "ok", signal: "failed", founder: "ok" } });
    const drop = section("החבילה של היום");
    await user.click(within(drop).getByRole("button", { name: "כתיבה מחדש של החבילה" }));
    expect(onRewrite).not.toHaveBeenCalled();
    await user.click(within(drop).getByRole("button", { name: "הקישו שוב כדי לכתוב מחדש" }));
    expect(onRewrite).toHaveBeenCalledTimes(1);
    expect(onRebuild).not.toHaveBeenCalled();
    expect(within(drop).getByText("תדר").closest("li")).toHaveTextContent(/מוכן/);
    expect(within(drop).getByRole("button", { name: "כתיבה מחדש של החבילה" })).toBeEnabled();
  });

  it("disables both drop buttons while a rewrite runs, and shows its message", async () => {
    let finish!: (r: { message: string | null; sections: null }) => void;
    const onRewrite = vi.fn(() => new Promise<{ message: string | null; sections: null }>((r) => (finish = r)));
    const { user } = view({ onRewrite });
    const drop = section("החבילה של היום");
    await user.click(within(drop).getByRole("button", { name: "כתיבה מחדש של החבילה" }));
    await user.click(within(drop).getByRole("button", { name: "הקישו שוב כדי לכתוב מחדש" }));
    expect(within(drop).getByRole("button", { name: /כותבים מחדש/ })).toBeDisabled();
    expect(within(drop).getByRole("button", { name: /בניית החבילה של היום/ })).toBeDisabled();
    expect(within(drop).getByRole("status")).toHaveTextContent(/כל החלקים נבנים מחדש/);
    await act(async () => finish({ message: "ניסינו לבנות את החבילה של היום את המספר המרבי של פעמים. ננסה שוב מחר.", sections: null }));
    expect(within(drop).getByRole("status")).toHaveTextContent(/המספר המרבי/);
  });

  it("forgets a first rewrite tap after a few seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { onRewrite, user } = view();
    const drop = section("החבילה של היום");
    await user.click(within(drop).getByRole("button", { name: "כתיבה מחדש של החבילה" }));
    await act(async () => vi.advanceTimersByTime(4100));
    await user.click(within(drop).getByRole("button", { name: "כתיבה מחדש של החבילה" }));
    expect(onRewrite).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("shows the Morning notification section", () => {
    view({ vapidPublicKey: "BEl6-_w" });
    expect(section("התראת בוקר")).toHaveTextContent(/בכל בוקר/);
  });

  it("clears the offline caches when logging out", async () => {
    const deleted: string[] = [];
    vi.stubGlobal("caches", { keys: async () => ["engineeration-v1"], delete: async (n: string) => deleted.push(n) });
    const { logout, user } = view();
    await user.click(screen.getByRole("button", { name: "התנתקות" }));
    expect(logout).toHaveBeenCalled();
    await vi.waitFor(() => expect(deleted).toEqual(["engineeration-v1"]));
    vi.unstubAllGlobals();
  });

  it("offers log out", () => {
    view();
    expect(screen.getByRole("button", { name: "התנתקות" })).toBeInTheDocument();
  });
});
