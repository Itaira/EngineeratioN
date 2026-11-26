import { fireEvent, render, screen, within } from "@testing-library/react";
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
    const courses = section("My courses");
    expect(within(courses).getByText("Year 1 · Semester A")).toBeInTheDocument();
    expect(within(courses).getByRole("checkbox", { name: "Harmonic Analysis" })).toBeChecked();
    expect(within(courses).getByRole("checkbox", { name: "Calculus 1" })).not.toBeChecked();
    await user.click(within(courses).getByRole("checkbox", { name: "Calculus 1" }));
    await user.click(within(courses).getByRole("checkbox", { name: "Harmonic Analysis" }));
    await user.click(within(courses).getByRole("button", { name: "Save" }));
    expect(onSaveCourses).toHaveBeenCalledWith(["calc", "circ"]);
    expect(await within(courses).findByText("Saved")).toBeInTheDocument();
  });

  it("shows one marker slider per current course, labelled with the unit and its topics", () => {
    view();
    const where = section("Where I am");
    const circ = within(where).getByRole("group", { name: "Circuits" });
    const slider = within(circ).getByRole("slider");
    expect(slider).toHaveAttribute("min", "1");
    expect(slider).toHaveAttribute("max", "6");
    expect(slider).toHaveValue("4");
    expect(circ).toHaveTextContent("I'm about here: unit 4");
    expect(within(circ).getByText("Circuits topic 4")).toBeInTheDocument();
    expect(within(where).queryByRole("group", { name: "Calculus 1" })).toBeNull();
  });

  it("saves only the markers he moved", async () => {
    const { onSaveMarkers, user } = view();
    const where = section("Where I am");
    fireEvent.change(within(within(where).getByRole("group", { name: "Circuits" })).getByRole("slider"), { target: { value: "5" } });
    expect(within(where).getByRole("group", { name: "Circuits" })).toHaveTextContent("I'm about here: unit 5");
    expect(within(where).getByText("Circuits topic 5")).toBeInTheDocument();
    await user.click(within(where).getByRole("button", { name: "Save" }));
    expect(onSaveMarkers).toHaveBeenCalledWith({ circ: 5 });
    expect(await within(where).findByText("Saved")).toBeInTheDocument();
  });

  it("says whether each marker is estimated or set by him, and when", () => {
    view();
    const where = section("Where I am");
    const harm = within(where).getByRole("group", { name: "Harmonic Analysis" });
    expect(harm).toHaveTextContent("Set by you on Fri 20 Nov");
    expect(within(harm).queryByText("Estimated")).toBeNull();
    const circ = within(where).getByRole("group", { name: "Circuits" });
    expect(within(circ).getByText("Estimated")).toBeInTheDocument();
    expect(within(circ).queryByRole("button", { name: "Use estimate" })).toBeNull();
  });

  it("'Use estimate' removes a marker he set", async () => {
    const { onSaveMarkers, user } = view();
    const where = section("Where I am");
    await user.click(within(within(where).getByRole("group", { name: "Harmonic Analysis" })).getByRole("button", { name: "Use estimate" }));
    expect(onSaveMarkers).toHaveBeenCalledWith({ harm: null });
    expect(await within(where).findByText("Saved")).toBeInTheDocument();
  });

  it("saves the semester start", async () => {
    const { onSaveSemesterStart, user } = view();
    const start = section("Semester start");
    const input = within(start).getByLabelText("First day of the semester");
    expect(input).toHaveValue("2026-10-25");
    fireEvent.change(input, { target: { value: "2026-10-20" } });
    await user.click(within(start).getByRole("button", { name: "Save" }));
    expect(onSaveSemesterStart).toHaveBeenCalledWith("2026-10-20");
    expect(await within(start).findByText("Saved")).toBeInTheDocument();
  });

  it("says when a save fails", async () => {
    const { user } = view({ onSaveSemesterStart: vi.fn().mockRejectedValue(new Error("x")) });
    await user.click(within(section("Semester start")).getByRole("button", { name: "Save" }));
    expect(await within(section("Semester start")).findByRole("alert")).toHaveTextContent(/Couldn't save/);
  });

  it("shows this month's spend against $15 and today's on-demand count", () => {
    view();
    const spending = section("Spending");
    expect(spending).toHaveTextContent("$3.20 of $15");
    expect(spending).toHaveTextContent("4 of 30");
    expect(within(spending).getAllByRole("progressbar")).toHaveLength(2);
  });

  it("rebuilds today's drop and shows each section's status", async () => {
    const { onRebuild, user } = view({ dropSections: { spark: "ok", wider: "ok", signal: "failed", founder: "ok" } });
    const drop = section("Today's drop");
    expect(within(drop).getByText("Signal").closest("li")).toHaveTextContent(/Failed/);
    await user.click(within(drop).getByRole("button", { name: /Generate today's drop|Repair/ }));
    expect(onRebuild).toHaveBeenCalledTimes(1);
    expect(within(drop).getByText("Spark").closest("li")).toHaveTextContent(/Ready/);
  });

  it("shows the rebuild's message", async () => {
    const { user } = view({ onRebuild: vi.fn().mockResolvedValue({ message: "No API key is set yet", sections: null }) });
    await user.click(within(section("Today's drop")).getByRole("button", { name: /Generate today's drop/ }));
    expect(await within(section("Today's drop")).findByText("No API key is set yet")).toBeInTheDocument();
  });

  it("shows the Morning notification section", () => {
    view({ vapidPublicKey: "BEl6-_w" });
    expect(section("Morning notification")).toHaveTextContent(/each morning/i);
  });

  it("clears the offline caches when logging out", async () => {
    const deleted: string[] = [];
    vi.stubGlobal("caches", { keys: async () => ["engineeration-v1"], delete: async (n: string) => deleted.push(n) });
    const { logout, user } = view();
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalled();
    await vi.waitFor(() => expect(deleted).toEqual(["engineeration-v1"]));
    vi.unstubAllGlobals();
  });

  it("offers Log out", () => {
    view();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });
});
