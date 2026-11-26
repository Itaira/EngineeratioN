import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import AppError from "./error";
import Loading from "./loading";

describe("(app) error boundary", () => {
  it("says something went wrong, retries on Try again, logs the error and links back to Today", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const err = Object.assign(new Error("store down"), { digest: "abc" });
    render(<AppError error={err} retry={retry} reset={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "משהו השתבש." })).toBeInTheDocument();
    expect(screen.queryByText(/store down/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "לנסות שוב" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "חזרה להיום" })).toHaveAttribute("href", "/");
    expect(log).toHaveBeenCalledWith(err);
    log.mockRestore();
  });
});

describe("(app) loading skeleton", () => {
  it("announces loading and draws placeholder silhouettes", () => {
    const { container } = render(<Loading />);
    expect(screen.getByRole("status")).toHaveTextContent("טוענים…");
    expect(container.querySelectorAll("[data-silhouette]").length).toBeGreaterThanOrEqual(3);
  });
});
