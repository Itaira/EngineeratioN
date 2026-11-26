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
    expect(screen.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
  });

  it("is hidden while a lesson plays", () => {
    path = "/lesson/2026-11-26/spark";
    render(<TabBar />);
    expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
  });
});
