import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Formula } from "./Formula";

describe("Formula", () => {
  it("renders TeX with KaTeX", () => {
    const { container } = render(<Formula tex={"\\frac{1}{2}"} />);
    expect(container.querySelector(".katex")).not.toBeNull();
    expect(container.querySelector("code")).toBeNull();
  });

  it("falls back to the raw string in <code> when the TeX does not parse", () => {
    render(<Formula tex={"\\frac{1}{"} />);
    const raw = screen.getByText("\\frac{1}{");
    expect(raw).toBeInTheDocument();
    expect(raw.tagName).toBe("CODE");
  });
});
