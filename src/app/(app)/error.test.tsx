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
    expect(screen.getByRole("heading", { name: /something went wrong/i })).toBeInTheDocument();
    expect(screen.queryByText(/store down/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: /back to today/i })).toHaveAttribute("href", "/");
    expect(log).toHaveBeenCalledWith(err);
    log.mockRestore();
  });
});

describe("(app) loading skeleton", () => {
  it("announces loading and draws placeholder silhouettes", () => {
    const { container } = render(<Loading />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(container.querySelectorAll("[data-silhouette]").length).toBeGreaterThanOrEqual(3);
  });
});
