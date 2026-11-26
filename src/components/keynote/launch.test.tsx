import { renderHook } from "@testing-library/react";
import type { MouseEvent } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { beginLaunch, endLaunch, launchPending, useLaunchArrival } from "./launch";
import { sparkDrawing } from "./geometry";

const box = (x: number, y: number, w: number, h: number) => {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y, toJSON: () => ({}) }) as DOMRect;
  return el;
};
const click = (over: Partial<MouseEvent> = {}) => ({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...over }) as MouseEvent;
const drawing = sparkDrawing(null);

afterEach(() => endLaunch());

describe("the launch from Today into the lesson", () => {
  it("starts on a plain tap of Start and waits, with no time limit, for the card", () => {
    beginLaunch(box(8, 120, 374, 224), drawing, "var(--color-spark)", click());
    expect(launchPending()).toBe(true);
  });

  it("does not start for a click that opens a new tab, or an object with no size", () => {
    beginLaunch(box(8, 120, 374, 224), drawing, "x", click({ metaKey: true }));
    expect(launchPending()).toBe(false);
    beginLaunch(box(0, 0, 0, 0), drawing, "x", click());
    expect(launchPending()).toBe(false);
  });

  it("lands on the hook card: the card hides its own object until the copy arrives, and skips its power-on", () => {
    beginLaunch(box(8, 120, 374, 224), drawing, "x", click());
    const target = box(28, 160, 358, 224);
    const { result } = renderHook(() => useLaunchArrival({ current: target }, true));
    expect(result.current).toBe(true);
    expect(target.style.opacity).toBe("0");
    expect(launchPending()).toBe(false);
  });

  it("does nothing when the lesson is opened another way", () => {
    const target = box(28, 160, 358, 224);
    const { result } = renderHook(() => useLaunchArrival({ current: target }, true));
    expect(result.current).toBe(false);
    expect(target.style.opacity).toBe("");
  });
});
