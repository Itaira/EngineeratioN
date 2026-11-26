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
    expect(screen.getByRole("link", { name: /What a circuit is: Ohm and Kirchhoff/ })).toHaveAttribute("href", "/lesson/2026-11-20/spark");
  });

  it("links a served but unfinished topic to its lesson too, and marks it half-lit", () => {
    view();
    const link = screen.getByRole("link", { name: /DC analysis/ });
    expect(link).toHaveAttribute("href", "/lesson/2026-11-21/spark");
    expect(link).toHaveAttribute("data-state", "half");
    expect(link).toHaveAccessibleName(/started/);
  });

  it("opens a sheet for a dim topic, and Teach me this tomorrow calls onRequest with its id", async () => {
    const { onRequest, user } = view();
    await user.click(screen.getByRole("button", { name: /Bode diagrams/ }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("Circuits and Linear Systems")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Teach me this tomorrow" }));
    expect(onRequest).toHaveBeenCalledWith("circuits-linear-systems/bode-frequency-response");
    expect(await within(sheet).findByRole("status")).toHaveTextContent(/next Spark/);
  });

  it("marks the requested topic on the map after a request", async () => {
    const { user } = view();
    const dot = screen.getByRole("button", { name: /Bode diagrams/ });
    await user.click(dot);
    await user.click(screen.getByRole("button", { name: "Teach me this tomorrow" }));
    await screen.findByRole("status");
    expect(dot).toHaveAttribute("data-state", "requested");
    expect(dot).toHaveAccessibleName(/requested/);
  });

  it("shows a stored request as requested, with no second request offered", async () => {
    const { user } = view({ requestedTopicId: "circuits-linear-systems/stability" });
    const dot = screen.getByRole("button", { name: /Stability and Bode synthesis/ });
    expect(dot).toHaveAttribute("data-state", "requested");
    await user.click(dot);
    expect(within(screen.getByRole("dialog")).queryByRole("button", { name: "Teach me this tomorrow" })).toBeNull();
    expect(within(screen.getByRole("dialog")).getByText(/next Spark/)).toBeInTheDocument();
  });

  it("says so when the request fails, and keeps the button", async () => {
    const { user } = view({ onRequest: vi.fn().mockRejectedValue(new Error("boom")) });
    await user.click(screen.getByRole("button", { name: /Bode diagrams/ }));
    await user.click(screen.getByRole("button", { name: "Teach me this tomorrow" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't/);
    expect(screen.getByRole("button", { name: "Teach me this tomorrow" })).toBeEnabled();
  });

  it("closes the sheet with its close button and with Escape", async () => {
    const { user } = view();
    await user.click(screen.getByRole("button", { name: /Bode diagrams/ }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: /Bode diagrams/ }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows each cluster's done / total and the overall count", () => {
    view();
    expect(within(cluster("Circuits and Linear Systems")).getByText("1 / 12")).toBeInTheDocument();
    expect(within(cluster("Harmonic Analysis")).getByText("0 / 11")).toBeInTheDocument();
    expect(screen.getByText(/of 395 topics lit/)).toHaveTextContent("1 of 395 topics lit");
  });

  it("opens a collapsed group to show its clusters", async () => {
    const { user } = view();
    expect(screen.queryByRole("region", { name: "Calculus 1" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Year 1/ }));
    expect(cluster("Calculus 1")).toBeInTheDocument();
  });
});

describe("mapGroups", () => {
  const ids = (g: ReturnType<typeof mapGroups>, name: string) => g.find((x) => x.name === name)!.courses.map((c) => c.id);

  it("splits the degree into five groups that hold every course once", () => {
    const groups = mapGroups(COURSES, DEFAULT_COURSE_IDS);
    expect(groups.map((g) => g.name)).toEqual(["This semester", "Year 1", "Coming up", "Tracks", "Industry skills"]);
    expect(groups.flatMap((g) => g.courses).length).toBe(COURSES.length);
    expect(ids(groups, "This semester")).toEqual(DEFAULT_COURSE_IDS);
    expect(ids(groups, "Year 1")).toContain("calculus-1");
    expect(ids(groups, "Year 1")).toContain("digital-logic");
    expect(ids(groups, "Coming up")).toContain("physics-lab");
    expect(ids(groups, "Coming up")).toContain("signals-systems");
    expect(ids(groups, "Tracks")).toHaveLength(10);
    expect(ids(groups, "Industry skills")).toHaveLength(10);
  });

  it("treats every mandatory course as coming up when no course is current", () => {
    const groups = mapGroups(COURSES, []);
    expect(ids(groups, "Year 1")).toEqual([]);
    expect(ids(groups, "Coming up")).toContain("calculus-1");
  });
});
