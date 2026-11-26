import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const { TabBar } = await import("./TabBar");

describe("TabBar", () => {
  it("shows the four tabs with Today active on screens Today opens", () => {
    path = "/archive";
    render(<TabBar />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "היום" })).toHaveAttribute("aria-current", "page");
  });

  it("is hidden while a lesson plays", () => {
    path = "/lesson/2026-11-26/spark";
    render(<TabBar />);
    expect(screen.queryByRole("navigation", { name: "ניווט ראשי" })).toBeNull();
  });

  it.each([
    ["/map", "מפה"],
    ["/quests", "משימות"],
    ["/ideas", "רעיונות"],
    ["/settings", "היום"],
  ])("highlights the right tab on %s", (route, name) => {
    path = route;
    render(<TabBar />);
    expect(screen.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page")).toHaveLength(1);
  });

  it("lists the tabs in reading order, Today first (the bar runs right to left)", () => {
    path = "/";
    render(<TabBar />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["היום", "מפה", "משימות", "רעיונות"]);
  });
});
