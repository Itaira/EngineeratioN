import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const login = vi.fn();
vi.mock("./actions", () => ({ login: (...args: unknown[]) => login(...args) }));

import { LoginForm } from "./login-form";
import { PasscodePad } from "./passcode-pad";

function sentPasscode(call: number): FormDataEntryValue | null {
  return (login.mock.calls[call][1] as FormData).get("passcode");
}

async function tap(user: ReturnType<typeof userEvent.setup>, digits: string) {
  for (const d of digits) await user.click(screen.getByRole("button", { name: d }));
}

beforeEach(() => {
  login.mockReset();
  login.mockResolvedValue({ error: "קוד שגוי." });
});

describe("PasscodePad", () => {
  it("shows one dot per digit and fills them as digits are tapped", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={6} />);
    expect(screen.getByRole("status")).toHaveAccessibleName("0 מתוך 6 ספרות הוזנו");
    await tap(user, "12");
    expect(screen.getByRole("status")).toHaveAccessibleName("2 מתוך 6 ספרות הוזנו");
    expect(login).not.toHaveBeenCalled();
  });

  it("submits by itself on the last digit, keeping leading zeros", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={6} />);
    await tap(user, "012345");
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(sentPasscode(0)).toBe("012345");
  });

  it("does not submit before the last digit", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={4} />);
    await tap(user, "123");
    expect(login).not.toHaveBeenCalled();
    await tap(user, "4");
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(sentPasscode(0)).toBe("1234");
  });

  it("מחיקה (Delete) removes the last digit", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={4} />);
    await tap(user, "129");
    await user.click(screen.getByRole("button", { name: "מחיקה" }));
    expect(screen.getByRole("status")).toHaveAccessibleName("2 מתוך 4 ספרות הוזנו");
    await tap(user, "34");
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(sentPasscode(0)).toBe("1234");
  });

  it("after a wrong passcode it clears the dots, shows the error and accepts a new try", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={4} />);
    await tap(user, "1111");
    expect(await screen.findByRole("alert")).toHaveTextContent("קוד שגוי.");
    expect(screen.getByRole("status")).toHaveAccessibleName("0 מתוך 4 ספרות הוזנו");
    expect(screen.getByRole("status")).toHaveClass("passcode-shake");

    await tap(user, "2");
    expect(screen.getByRole("alert")).toHaveTextContent("");
    await tap(user, "222");
    await waitFor(() => expect(login).toHaveBeenCalledTimes(2));
    expect(sentPasscode(1)).toBe("2222");
  });

  it("works from a hardware keyboard, including Backspace", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={4} />);
    await user.keyboard("129{Backspace}34");
    await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
    expect(sentPasscode(0)).toBe("1234");
  });

  it("ignores letters and shortcut keys", async () => {
    const user = userEvent.setup();
    render(<PasscodePad length={4} />);
    await user.keyboard("a{Meta>}1{/Meta}b");
    expect(screen.getByRole("status")).toHaveAccessibleName("0 מתוך 4 ספרות הוזנו");
  });
});

describe("keypad layout", () => {
  it("keeps the keypad left to right (a keypad is not mirrored): 1 2 3 on the top row from the left", () => {
    render(<PasscodePad length={6} />);
    const one = screen.getByRole("button", { name: "1" });
    const grid = one.closest("[dir]")!;
    expect(grid).toHaveAttribute("dir", "ltr");
    expect([...grid.querySelectorAll("button")].slice(0, 3).map((b) => b.textContent?.[0])).toEqual(["1", "2", "3"]);
  });
});

describe("LoginForm", () => {
  it("shows the number pad when given a length", () => {
    render(<LoginForm keypadLength={6} />);
    expect(screen.getByText("הזינו קוד גישה")).toBeInTheDocument();
    expect(screen.queryByLabelText("קוד גישה")).not.toBeInTheDocument();
  });

  it("shows the text field when the passcode is not all digits", () => {
    render(<LoginForm keypadLength={null} />);
    expect(screen.getByLabelText("קוד גישה")).toBeInTheDocument();
    expect(screen.queryByText("הזינו קוד גישה")).not.toBeInTheDocument();
  });
});
