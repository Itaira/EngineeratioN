import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Card, Lesson } from "@/lib/content/schema";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { sampleDropHe } from "@/test/fixtures/sample-drop-he";
import { CardPlayer, keyStep, swipeStep, tapStep } from "./CardPlayer";

if (sampleDropHe.spark.status !== "ok" || sampleDrop.spark.status !== "ok") throw new Error("fixture spark must be ok");
/** The lesson as built now: Hebrew. */
const lesson: Lesson = sampleDropHe.spark.data;
/** A lesson stored before the app went Hebrew. */
const english: Lesson = sampleDrop.spark.data;

// The cards run right to left: the Left arrow goes forward, the Right arrow back.
const NEXT = "{ArrowLeft}";
const BACK = "{ArrowRight}";

type CardOf<T extends Card["type"]> = Extract<Card, { type: T }>;
const indexOf = (type: Card["type"]) => lesson.cards.findIndex((c) => c.type === type);
const cardOf = <T extends Card["type"]>(type: T) => lesson.cards[indexOf(type)] as CardOf<T>;

const quiz = cardOf("quiz");
const deeper = lesson.cards.at(-1) as CardOf<"deeper">;
const total = lesson.cards.length;

/** The card on screen; a card sliding out is aria-hidden, so role queries skip it. */
const current = () => screen.getByRole("region", { name: /^כרטיס \d+ מתוך \d+$/ });
const cardName = (i: number) => `כרטיס ${i} מתוך ${total}`;

function setup(props: Partial<Parameters<typeof CardPlayer>[0]> = {}) {
  const user = userEvent.setup();
  const onComplete = vi.fn<() => Promise<{ streak: number } | void>>().mockResolvedValue(undefined);
  const onFlag = vi.fn<(i: number) => Promise<void>>().mockResolvedValue(undefined);
  render(<CardPlayer lesson={lesson} date="2026-11-26" onComplete={onComplete} onFlag={onFlag} {...props} />);
  return { user, onComplete, onFlag };
}

async function goTo(user: ReturnType<typeof userEvent.setup>, index: number) {
  for (let i = 0; i < index; i++) await user.keyboard(NEXT);
  expect(current()).toHaveAccessibleName(cardName(index + 1));
}

describe("CardPlayer", () => {
  it("plays a lesson end to end: keys, a blocking quiz, Done once, deeper links", async () => {
    const { user, onComplete } = setup();

    await user.keyboard(NEXT); // hook -> idea
    expect(screen.getByText(cardOf("idea").title)).toBeInTheDocument();

    // advance to the quiz
    for (let i = 1; i < indexOf("quiz") - 1; i++) await user.keyboard(NEXT);
    await user.keyboard(NEXT);
    expect(screen.getByText(quiz.question)).toBeInTheDocument();

    // blocked until answered
    await user.keyboard(NEXT);
    expect(current()).toHaveAccessibleName(cardName(indexOf("quiz") + 1));
    expect(screen.getByRole("button", { name: "הבא" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: quiz.options[quiz.answerIndex] }));
    expect(screen.getByText(quiz.explanation)).toBeInTheDocument();

    // advance to the last card
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard(NEXT);
    expect(current()).toHaveAccessibleName(cardName(total));

    await user.click(screen.getByRole("button", { name: "סיימתי" }));
    await user.click(screen.getByRole("button", { name: "סיימתי" }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: deeper.links[0].label })).toHaveAttribute(
      "href",
      expect.stringContaining("youtube.com/results"),
    );
  });

  it("shows the celebration with the new streak and a way back to Today", async () => {
    const { user } = setup({ onComplete: vi.fn().mockResolvedValue({ streak: 3 }) });
    await goTo(user, indexOf("quiz"));
    await user.click(screen.getByRole("button", { name: quiz.options[0] }));
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard(NEXT);
    await user.click(screen.getByRole("button", { name: "סיימתי" }));

    const party = await screen.findByRole("status", { name: "השיעור הושלם" });
    expect(within(party).getByText("3 ימים ברצף")).toBeInTheDocument();
    expect(within(party).getByRole("link", { name: /חזרה להיום/ })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "סיימתי" })).toBeDisabled();
  });

  it("lets Done be pressed again if saving failed", async () => {
    const onComplete = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ streak: 1 });
    const { user } = setup({ onComplete });
    await goTo(user, indexOf("quiz"));
    await user.click(screen.getByRole("button", { name: quiz.options[0] }));
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard(NEXT);

    await user.click(screen.getByRole("button", { name: "סיימתי" }));
    expect(await screen.findByText(/השמירה נכשלה/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "סיימתי" }));
    expect(await screen.findByText("יום אחד ברצף")).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("goes back with the Right arrow (the cards run right to left) and stops at both ends", async () => {
    const { user } = setup();
    await user.keyboard(BACK);
    expect(current()).toHaveAccessibleName(cardName(1));
    await user.keyboard(`${NEXT}${NEXT}${BACK}`);
    expect(current()).toHaveAccessibleName(cardName(2));
    expect(screen.getByRole("button", { name: "הקודם" })).toBeEnabled();
  });

  it("ignores arrow keys typed into a field", async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Elsewhere" />
        <CardPlayer lesson={lesson} date="2026-11-26" onComplete={vi.fn()} onFlag={vi.fn()} />
      </>,
    );
    await user.click(screen.getByLabelText("Elsewhere"));
    await user.keyboard(NEXT);
    expect(current()).toHaveAccessibleName(cardName(1));
  });

  it("marks a wrong answer and the right one, locks the quiz, and keeps it answered on return", async () => {
    const { user } = setup();
    await goTo(user, indexOf("quiz"));
    const wrong = quiz.options.findIndex((_, i) => i !== quiz.answerIndex);
    await user.click(screen.getByRole("button", { name: quiz.options[wrong] }));

    expect(screen.getByText("לא בדיוק.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: quiz.options[wrong] })).toHaveAttribute("data-state", "wrong");
    expect(screen.getByRole("button", { name: quiz.options[quiz.answerIndex] })).toHaveAttribute("data-state", "correct");
    for (const option of quiz.options) expect(screen.getByRole("button", { name: option })).toBeDisabled();

    await user.keyboard(`${NEXT}${BACK}`);
    expect(current()).toHaveAccessibleName(cardName(indexOf("quiz") + 1));
    expect(screen.getByRole("button", { name: quiz.options[wrong] })).toHaveAttribute("data-state", "wrong");
    expect(within(current()).getByText(quiz.explanation)).toBeInTheDocument();
  });

  it("taps: left third advances, right third goes back, a tap on a control does neither", async () => {
    const { user } = setup();
    const rect = { left: 0, top: 0, width: 300, height: 600, right: 300, bottom: 600, x: 0, y: 0, toJSON: () => ({}) };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
    const tap = (clientX: number, target: Element = current()) =>
      user.pointer({ keys: "[MouseLeft]", target, coords: { clientX, clientY: 300 } });

    await tap(20);
    expect(current()).toHaveAccessibleName(cardName(2));
    await tap(150);
    expect(current()).toHaveAccessibleName(cardName(2));
    await tap(280);
    expect(current()).toHaveAccessibleName(cardName(1));

    await tap(20, within(current()).getByRole("button", { name: "דיווח על טעות בכרטיס" }));
    expect(current()).toHaveAccessibleName(cardName(1));
    vi.restoreAllMocks();
  });

  it("flags a card with one tap and confirms", async () => {
    const { user, onFlag } = setup();
    await user.keyboard(NEXT);
    await user.click(within(current()).getByRole("button", { name: "דיווח על טעות בכרטיס" }));
    expect(onFlag).toHaveBeenCalledWith(1);
    expect(within(current()).getByText("תודה, דווח")).toBeInTheDocument();
    expect(within(current()).queryByRole("button", { name: "דיווח על טעות בכרטיס" })).toBeNull();
    expect(current()).toHaveAccessibleName(cardName(2));
  });

  it("labels every card as AI-written", async () => {
    const { user } = setup();
    for (let i = 0; i < total; i++) {
      expect(within(current()).getByText("נכתב ב-AI")).toBeInTheDocument();
      if (lesson.cards[i].type === "quiz") await user.click(screen.getByRole("button", { name: quiz.options[0] }));
      await user.keyboard(NEXT);
    }
  });

  it("renders the idea card's formula with the Hebrew term and its English gloss, and isolates inline Latin", async () => {
    const idea = cardOf("idea");
    const withInline: Lesson = {
      ...lesson,
      cards: lesson.cards.map((c) => (c.type === "idea" ? { ...c, formula: null, text: "מריצים את זה ב-C++ ובודקים ב-LTspice." } : c)),
    };
    const user = userEvent.setup();
    render(<CardPlayer lesson={withInline} date="2026-11-26" onComplete={vi.fn()} onFlag={vi.fn()} />);
    await user.keyboard(NEXT);

    const card = current();
    // The term is the title, so the gloss adds only its English name, as a left-to-right island.
    const en = within(card).getByText(idea.hebrew!.en);
    expect(en).toHaveAttribute("dir", "ltr");
    expect(en).toHaveAttribute("lang", "en");
    const cpp = within(card).getAllByText("C++")[0];
    expect(cpp.tagName).toBe("BDI");
    expect(cpp).toHaveAttribute("dir", "ltr");
  });

  it("plays a lesson stored in English left to right inside the Hebrew player, its Hebrew terms isolated", async () => {
    const idea = english.cards.find((c) => c.type === "idea") as CardOf<"idea">;
    const withInline: Lesson = {
      ...english,
      cards: english.cards.map((c) => (c.type === "idea" ? { ...c, text: "Watch the impedance (עכבה) here." } : c)),
    };
    const user = userEvent.setup();
    const { container } = render(<CardPlayer lesson={withInline} date="2026-11-26" onComplete={vi.fn()} onFlag={vi.fn()} />);
    expect(container.querySelector('[dir="ltr"][lang="en"]')).toContainElement(current());
    await user.keyboard(NEXT);

    const card = current();
    expect(card.querySelector(".katex")).not.toBeNull();
    const he = within(card).getByText(idea.hebrew!.he);
    expect(he).toHaveAttribute("dir", "rtl");
    expect(he).toHaveAttribute("lang", "he");
    expect(he.parentElement).toHaveTextContent(`${idea.hebrew!.en}:${idea.hebrew!.he}`);
    const inline = within(card).getByText("עכבה");
    expect(inline.tagName).toBe("BDI");
    expect(inline).toHaveAttribute("lang", "he");
  });

  it("keeps a Hebrew lesson's cards right to left (no direction override)", () => {
    const { container } = render(<CardPlayer lesson={lesson} date="2026-11-26" onComplete={vi.fn()} onFlag={vi.fn()} />);
    expect(container.querySelector('[lang="en"][dir="ltr"]')).toBeNull();
  });

  it("draws the plot and the live widget", async () => {
    const { user } = setup();
    const plotAt = lesson.cards.findIndex((c) => c.type === "visual" && c.visual.kind === "plot");
    await goTo(user, plotAt);
    const svg = within(current()).getByRole("img", { name: "גרף של f(t) כפונקציה של t (רדיאנים)" });
    // The trace is a smooth curve through every stored point: a move to the first, then one segment per point after it.
    const trace = svg.querySelector("path[data-trace]")!;
    expect(trace.getAttribute("d")!.match(/[MC]/g)).toHaveLength(60);
    expect(within(svg).getByText("t (רדיאנים)")).toBeInTheDocument();

    await user.keyboard(NEXT);
    const widget = within(current()).getByRole("group", { name: "טור פורייה" });
    expect(within(widget).getByRole("status")).toHaveTextContent("7 הרמוניות · גל ריבועי");
    expect(within(widget).getByRole("slider", { name: "הרמוניות" })).toHaveValue("7");
  });

  describe("on a widget card", () => {
    // jsdom has no PointerEvent; motion's drag needs one with pointerId and isPrimary.
    class FakePointerEvent extends MouseEvent {
      pointerId: number;
      isPrimary: boolean;
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
        this.isPrimary = init.isPrimary ?? true;
        this.pointerType = init.pointerType ?? "touch";
      }
    }
    const widgetAt = lesson.cards.findIndex((c) => c.type === "visual" && c.visual.kind === "widget");

    /** A 200px drag to the right starting on `from`: the finger moving left to right, which turns a card forward. */
    async function dragForward(from: Element) {
      const at = (clientX: number) => ({ clientX, clientY: 300, pointerId: 1, isPrimary: true, button: 0, buttons: 1, bubbles: true });
      fireEvent.pointerDown(from, at(50));
      for (let x = 70; x <= 250; x += 20) {
        fireEvent.pointerMove(from, at(x));
        await act(() => new Promise((r) => setTimeout(r, 16)));
      }
      fireEvent.pointerUp(from, at(250));
      await act(() => new Promise((r) => setTimeout(r, 30)));
    }

    it("swipes from the card body but never from a slider, the wave switch or the gaps between them", async () => {
      vi.stubGlobal("PointerEvent", FakePointerEvent);
      const { user } = setup();
      await goTo(user, widgetAt);
      const widget = within(current()).getByRole("group", { name: "טור פורייה" });
      const slider = within(widget).getByRole("slider", { name: "הרמוניות" });
      const square = within(widget).getByRole("radio", { name: "ריבועי" }).closest("label")!;
      const controls = slider.closest("[data-no-swipe]")!.parentElement!;

      for (const target of [slider, square, controls]) {
        await dragForward(target);
        expect(current()).toHaveAccessibleName(cardName(widgetAt + 1));
      }

      // The arrow keys move the focused slider, not the card.
      slider.focus();
      await user.keyboard(NEXT);
      await user.keyboard(BACK);
      expect(current()).toHaveAccessibleName(cardName(widgetAt + 1));

      // The same drag from the card itself does turn it.
      await dragForward(current());
      expect(current()).toHaveAccessibleName(cardName(widgetAt + 2));
      vi.unstubAllGlobals();
    });

    it("does not turn the card on a tap of a slider in the left third", async () => {
      const { user } = setup();
      await goTo(user, widgetAt);
      const rect = { left: 0, top: 0, width: 300, height: 600, right: 300, bottom: 600, x: 0, y: 0, toJSON: () => ({}) };
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
      const slider = within(current()).getByRole("slider", { name: "הרמוניות" });
      await user.pointer({ keys: "[MouseLeft]", target: slider, coords: { clientX: 20, clientY: 300 } });
      expect(current()).toHaveAccessibleName(cardName(widgetAt + 1));
      vi.restoreAllMocks();
    });
  });

  it("opens deeper links in a new tab", async () => {
    const { user } = setup();
    await goTo(user, indexOf("quiz"));
    await user.click(screen.getByRole("button", { name: quiz.options[0] }));
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard(NEXT);
    for (const link of deeper.links) {
      const a = screen.getByRole("link", { name: link.label });
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByRole("link", { name: deeper.links[1].label })).toHaveAttribute(
      "href",
      expect.stringContaining("google.com/search"),
    );
  });

  it("has a close link back to Today and a progress bar", () => {
    setup();
    expect(screen.getByRole("link", { name: "סגירת השיעור" })).toHaveAttribute("href", "/");
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", String(total));
  });

  it("removes the card that slid out once its exit ends", async () => {
    const { user } = setup();
    await user.keyboard(NEXT);
    await waitFor(() => expect(screen.getAllByRole("region")).toHaveLength(1));
  });
});

describe("swipeStep", () => {
  it("turns a drag into next, back or nothing: a swipe to the right (finger moving left to right) is next", () => {
    expect(swipeStep(120, 0)).toBe(1);
    expect(swipeStep(-120, 0)).toBe(-1);
    expect(swipeStep(30, 800)).toBe(1);
    expect(swipeStep(-30, -800)).toBe(-1);
    expect(swipeStep(30, 100)).toBe(0);
    expect(swipeStep(5, 900)).toBe(0);
  });

  it("taps and keys run the same way: left third and Left arrow are next", () => {
    expect(tapStep(0.1)).toBe(1);
    expect(tapStep(0.5)).toBe(0);
    expect(tapStep(0.9)).toBe(-1);
    expect(keyStep("ArrowLeft")).toBe(1);
    expect(keyStep("ArrowRight")).toBe(-1);
    expect(keyStep("Enter")).toBe(0);
  });

  describe("לשאול על זה", () => {
    const ask = { section: "spark" as const, gate: { remaining: 30 } };
    const toLast = async (user: ReturnType<typeof userEvent.setup>) => {
      await goTo(user, indexOf("quiz"));
      await user.click(screen.getByRole("button", { name: quiz.options[0] }));
      for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard(NEXT);
    };

    it("is offered on the last card only", async () => {
      const { user } = setup({ ask });
      expect(screen.queryByRole("button", { name: "לשאול על זה" })).toBeNull();
      await toLast(user);
      expect(screen.getByRole("button", { name: "לשאול על זה" })).toBeInTheDocument();
    });

    it("is not offered when no ask prop is given", async () => {
      const { user } = setup();
      await toLast(user);
      expect(screen.queryByRole("button", { name: "לשאול על זה" })).toBeNull();
    });

    it("typing and pressing its buttons never turns the card", async () => {
      const { user } = setup({ ask });
      await toLast(user);
      await user.click(screen.getByRole("button", { name: "לשאול על זה" }));
      await user.type(screen.getByRole("textbox", { name: "השאלה שלך" }), "ab{ArrowLeft}{ArrowLeft}{ArrowRight}");
      await user.click(screen.getByRole("button", { name: "סגירת השאלות" }));
      await user.click(screen.getByRole("button", { name: "לשאול על זה" }));
      expect(current()).toHaveAccessibleName(cardName(total));
    });
  });
});
