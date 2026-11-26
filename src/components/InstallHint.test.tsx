import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InstallHint } from "./InstallHint";

const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function env(ua: string, standalone: boolean) {
  vi.stubGlobal("navigator", { userAgent: ua, maxTouchPoints: 5, standalone });
  vi.stubGlobal("matchMedia", () => ({ matches: standalone }));
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("InstallHint", () => {
  it("shows an Add to Home Screen line on iOS Safari outside standalone mode", () => {
    env(IPHONE_SAFARI, false);
    render(<InstallHint />);
    expect(screen.getByRole("note")).toHaveTextContent(/add to home screen/i);
  });

  it("shows nothing when already installed, or on other browsers", () => {
    env(IPHONE_SAFARI, true);
    const { container } = render(<InstallHint />);
    expect(container).toBeEmptyDOMElement();
    env("Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36", false);
    const other = render(<InstallHint />);
    expect(other.container).toBeEmptyDOMElement();
  });

  it("can be dismissed, and stays dismissed on the next visit", async () => {
    env(IPHONE_SAFARI, false);
    const user = userEvent.setup();
    const first = render(<InstallHint />);
    await user.click(screen.getByRole("button", { name: /dismiss/i }));
    expect(first.container).toBeEmptyDOMElement();
    expect(localStorage.getItem("engineeration:install-hint-dismissed")).toBe("1");
    first.unmount();
    const second = render(<InstallHint />);
    expect(second.container).toBeEmptyDOMElement();
  });
});
