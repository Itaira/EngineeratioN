import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { WIDGET_IDS, WIDGETS, type WidgetId } from "@/lib/widgets/registry";
import { WidgetHost } from "./WidgetHost";

const readout = () => screen.getByRole("status");

describe("WidgetHost", () => {
  it("shows the RC cutoff, and moving a slider changes the readout", () => {
    render(<WidgetHost widgetId="rc-filter" params={[{ name: "r_ohm", value: 1000 }]} />);
    expect(readout()).toHaveTextContent("159 Hz");
    expect(readout()).toHaveTextContent("1 ms");

    const r = screen.getByRole("slider", { name: "Resistance" });
    expect(r).toHaveAttribute("aria-valuetext", "1 kΩ");
    fireEvent.change(r, { target: { value: (r as HTMLInputElement).max } });
    expect(readout()).toHaveTextContent("1.59 Hz");
    expect(r).toHaveAttribute("aria-valuetext", "100 kΩ");
  });

  it("moves the wide-range sliders on a log scale", () => {
    render(<WidgetHost widgetId="rc-filter" params={[]} />);
    const c = screen.getByRole("slider", { name: "Capacitance" }) as HTMLInputElement;
    // The midpoint of 0.01–100 µF on a log scale is 1 µF, not 50 µF.
    fireEvent.change(c, { target: { value: String(Number(c.max) / 2) } });
    expect(c).toHaveAttribute("aria-valuetext", "1 µF");
    fireEvent.change(c, { target: { value: c.min } });
    expect(c).toHaveAttribute("aria-valuetext", "0.01 µF");
    expect(readout()).toHaveTextContent("15.9 kHz");
  });

  it("starts from the lesson's parameters, clamped to range", () => {
    render(<WidgetHost widgetId="fourier-series" params={[{ name: "harmonics", value: 999 }, { name: "wave", value: 2 }]} />);
    expect(readout()).toHaveTextContent("50 harmonics");
    expect(readout()).toHaveTextContent("Triangle");
    expect(screen.getByRole("radio", { name: "Triangle" })).toBeChecked();
  });

  it("switches the Fourier wave with a segmented control and counts harmonics with a slider", async () => {
    const user = userEvent.setup();
    render(<WidgetHost widgetId="fourier-series" params={[{ name: "wave", value: 0 }, { name: "harmonics", value: 7 }]} />);
    expect(readout()).toHaveTextContent("7 harmonics · Square wave");
    await user.click(screen.getByRole("radio", { name: "Sawtooth" }));
    expect(readout()).toHaveTextContent("Sawtooth wave");
    fireEvent.change(screen.getByRole("slider", { name: "Harmonics" }), { target: { value: "1" } });
    expect(readout()).toHaveTextContent("1 harmonic · Sawtooth wave");
  });

  it("shows only the parameters that apply to the chosen distribution", async () => {
    const user = userEvent.setup();
    render(<WidgetHost widgetId="distribution" params={[]} />);
    expect(screen.getByRole("slider", { name: "Trials n" })).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "Mean" })).toBeNull();
    expect(readout()).toHaveTextContent("Mean 10 · SD 2.24");

    await user.click(screen.getByRole("radio", { name: "Poisson" }));
    expect(screen.queryByRole("slider", { name: "Trials n" })).toBeNull();
    expect(screen.getByRole("slider", { name: "Rate lambda" })).toBeInTheDocument();
    expect(readout()).toHaveTextContent("Mean 4 · SD 2");

    await user.click(screen.getByRole("radio", { name: "Normal" }));
    expect(screen.getByRole("slider", { name: "Standard deviation" })).toBeInTheDocument();
    expect(readout()).toHaveTextContent("Mean 0 · SD 1");
  });

  it("reads out the RLC resonance and Q", () => {
    render(<WidgetHost widgetId="rlc-resonance" params={[]} />);
    expect(readout()).toHaveTextContent("f₀ = 1.59 kHz · Q = 2");
  });

  it("reads out the box energy and level", () => {
    render(<WidgetHost widgetId="particle-in-box" params={[{ name: "n", value: 2 }]} />);
    expect(readout()).toHaveTextContent("E₂ = 1.5 eV · n = 2");
  });

  it("reads out z and its power in polar form", () => {
    render(<WidgetHost widgetId="complex-plane" params={[]} />);
    expect(readout()).toHaveTextContent("z = 1.41∠45° · z² = 2∠90°");
    fireEvent.change(screen.getByRole("slider", { name: "Power" }), { target: { value: "4" } });
    expect(readout()).toHaveTextContent("z⁴ = 4∠180°");
  });

  it("names the first power plain z, not z¹", () => {
    const { container } = render(<WidgetHost widgetId="complex-plane" params={[{ name: "power", value: 1 }]} />);
    expect(readout()).toHaveTextContent("z = 1.41∠45° · z = 1.41∠45°");
    expect(container.textContent).not.toContain("z¹");
    expect(container.innerHTML).not.toContain("z¹");
  });

  it("samples the Fourier partial sum at 2000 points", () => {
    const { container } = render(<WidgetHost widgetId="fourier-series" params={[]} />);
    // The partial sum is the lit trace (a path of points joined by lines); the threads are polylines.
    const traces = [...container.querySelectorAll("path[data-trace]")].map((p) => p.getAttribute("d")!.match(/[ML]/g)!.length);
    expect(traces).toContain(2000);
  });

  it("scrubs the convolution and reads out the overlap area", () => {
    render(<WidgetHost widgetId="convolution" params={[{ name: "width_a", value: 2 }, { name: "width_b", value: 1 }]} />);
    const t = screen.getByRole("slider", { name: "Shift t" });
    fireEvent.change(t, { target: { value: "0" } });
    expect(readout()).toHaveTextContent("Overlap area 1 at t = 0");
    fireEvent.change(t, { target: { value: "1.25" } });
    expect(readout()).toHaveTextContent("Overlap area 0.25 at t = 1.25");
  });

  it("says when sampling aliases the signal", () => {
    render(<WidgetHost widgetId="sampling-aliasing" params={[{ name: "signal_hz", value: 7 }, { name: "sample_hz", value: 8 }]} />);
    expect(readout()).toHaveTextContent("Appears as 1 Hz · aliased");
    fireEvent.change(screen.getByRole("slider", { name: "Signal frequency" }), { target: { value: "3" } });
    expect(readout()).toHaveTextContent("Appears as 3 Hz · not aliased");
  });

  it("shows a fallback for an unknown widget id", () => {
    render(<WidgetHost widgetId={"theremin" as WidgetId} params={[]} />);
    expect(screen.getByText("This widget isn't available")).toBeInTheDocument();
  });

  it("gives every slider a 44px touch target that does not scroll the page", () => {
    render(<WidgetHost widgetId="rlc-resonance" params={[]} />);
    for (const s of screen.getAllByRole("slider")) {
      // touch-none is Tailwind's `touch-action: none` (jsdom drops that property from inline styles).
      expect(s).toHaveClass("h-11", "touch-none");
      expect(s.closest("[data-no-swipe]")).not.toBeNull();
    }
  });
});

describe.each(WIDGET_IDS)("%s", (id) => {
  it("mounts with default parameters", () => {
    render(<WidgetHost widgetId={id} params={[]} />);
    const host = screen.getByRole("group", { name: WIDGETS[id].title });
    expect(within(host).getAllByRole("img").length).toBeGreaterThan(0);
    expect(within(host).getByRole("status").textContent).not.toBe("");
    expect(within(host).getAllByRole("slider").length).toBeGreaterThan(0);
  });
});
