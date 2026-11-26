import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Card, Lesson } from "@/lib/content/schema";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { CardPlayer, swipeStep } from "./CardPlayer";

if (sampleDrop.spark.status !== "ok") throw new Error("fixture spark must be ok");
const lesson: Lesson = sampleDrop.spark.data;

type CardOf<T extends Card["type"]> = Extract<Card, { type: T }>;
const indexOf = (type: Card["type"]) => lesson.cards.findIndex((c) => c.type === type);
const cardOf = <T extends Card["type"]>(type: T) => lesson.cards[indexOf(type)] as CardOf<T>;

const quiz = cardOf("quiz");
const deeper = lesson.cards.at(-1) as CardOf<"deeper">;
const total = lesson.cards.length;

/** The card on screen; a card sliding out is aria-hidden, so role queries skip it. */
const current = () => screen.getByRole("region", { name: /^card \d+ of \d+$/i });

function setup(props: Partial<Parameters<typeof CardPlayer>[0]> = {}) {
  const user = userEvent.setup();
  const onComplete = vi.fn<() => Promise<{ streak: number } | void>>().mockResolvedValue(undefined);
  const onFlag = vi.fn<(i: number) => Promise<void>>().mockResolvedValue(undefined);
  render(<CardPlayer lesson={lesson} date="2026-11-26" onComplete={onComplete} onFlag={onFlag} {...props} />);
  return { user, onComplete, onFlag };
}

async function goTo(user: ReturnType<typeof userEvent.setup>, index: number) {
  for (let i = 0; i < index; i++) await user.keyboard("{ArrowRight}");
  expect(current()).toHaveAccessibleName(`Card ${index + 1} of ${total}`);
}

describe("CardPlayer", () => {
  it("plays a lesson end to end: keys, a blocking quiz, Done once, deeper links", async () => {
    const { user, onComplete } = setup();

    await user.keyboard("{ArrowRight}"); // hook -> idea
    expect(screen.getByText(cardOf("idea").title)).toBeInTheDocument();

    // advance to the quiz
    for (let i = 1; i < indexOf("quiz") - 1; i++) await user.keyboard("{ArrowRight}");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText(quiz.question)).toBeInTheDocument();

    // blocked until answered
    await user.keyboard("{ArrowRight}");
    expect(current()).toHaveAccessibleName(`Card ${indexOf("quiz") + 1} of ${total}`);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: quiz.options[quiz.answerIndex] }));
    expect(screen.getByText(quiz.explanation)).toBeInTheDocument();

    // advance to the last card
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard("{ArrowRight}");
    expect(current()).toHaveAccessibleName(`Card ${total} of ${total}`);

    await user.click(screen.getByRole("button", { name: /done/i }));
    await user.click(screen.getByRole("button", { name: /done/i }));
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
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard("{ArrowRight}");
    await user.click(screen.getByRole("button", { name: /done/i }));

    const party = await screen.findByRole("status", { name: /lesson done/i });
    expect(within(party).getByText("3-day streak")).toBeInTheDocument();
    expect(within(party).getByRole("link", { name: /back to today/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: /done/i })).toBeDisabled();
  });

  it("lets Done be pressed again if saving failed", async () => {
    const onComplete = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ streak: 1 });
    const { user } = setup({ onComplete });
    await goTo(user, indexOf("quiz"));
    await user.click(screen.getByRole("button", { name: quiz.options[0] }));
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard("{ArrowRight}");

    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(await screen.findByText(/couldn't save/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /done/i }));
    expect(await screen.findByText("1-day streak")).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("goes back with the left arrow and stops at both ends", async () => {
    const { user } = setup();
    await user.keyboard("{ArrowLeft}");
    expect(current()).toHaveAccessibleName(`Card 1 of ${total}`);
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
    expect(current()).toHaveAccessibleName(`Card 2 of ${total}`);
    expect(screen.getByRole("button", { name: "Back" })).toBeEnabled();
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
    await user.keyboard("{ArrowRight}");
    expect(current()).toHaveAccessibleName(`Card 1 of ${total}`);
  });

  it("marks a wrong answer and the right one, locks the quiz, and keeps it answered on return", async () => {
    const { user } = setup();
    await goTo(user, indexOf("quiz"));
    const wrong = quiz.options.findIndex((_, i) => i !== quiz.answerIndex);
    await user.click(screen.getByRole("button", { name: quiz.options[wrong] }));

    expect(screen.getByText(/not quite/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: quiz.options[wrong] })).toHaveAttribute("data-state", "wrong");
    expect(screen.getByRole("button", { name: quiz.options[quiz.answerIndex] })).toHaveAttribute("data-state", "correct");
    for (const option of quiz.options) expect(screen.getByRole("button", { name: option })).toBeDisabled();

    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(current()).toHaveAccessibleName(`Card ${indexOf("quiz") + 1} of ${total}`);
    expect(screen.getByRole("button", { name: quiz.options[wrong] })).toHaveAttribute("data-state", "wrong");
    expect(within(current()).getByText(quiz.explanation)).toBeInTheDocument();
  });

  it("taps: right third advances, left third goes back, a tap on a control does neither", async () => {
    const { user } = setup();
    const rect = { left: 0, top: 0, width: 300, height: 600, right: 300, bottom: 600, x: 0, y: 0, toJSON: () => ({}) };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
    const tap = (clientX: number, target: Element = current()) =>
      user.pointer({ keys: "[MouseLeft]", target, coords: { clientX, clientY: 300 } });

    await tap(280);
    expect(current()).toHaveAccessibleName(`Card 2 of ${total}`);
    await tap(150);
    expect(current()).toHaveAccessibleName(`Card 2 of ${total}`);
    await tap(20);
    expect(current()).toHaveAccessibleName(`Card 1 of ${total}`);

    await tap(280, within(current()).getByRole("button", { name: /flag this card/i }));
    expect(current()).toHaveAccessibleName(`Card 1 of ${total}`);
    vi.restoreAllMocks();
  });

  it("flags a card with one tap and confirms", async () => {
    const { user, onFlag } = setup();
    await user.keyboard("{ArrowRight}");
    await user.click(within(current()).getByRole("button", { name: /flag this card/i }));
    expect(onFlag).toHaveBeenCalledWith(1);
    expect(within(current()).getByText("Thanks, flagged")).toBeInTheDocument();
    expect(within(current()).queryByRole("button", { name: /flag this card/i })).toBeNull();
    expect(current()).toHaveAccessibleName(`Card 2 of ${total}`);
  });

  it("labels every card AI-written", async () => {
    const { user } = setup();
    for (let i = 0; i < total; i++) {
      expect(within(current()).getByText("AI-written")).toBeInTheDocument();
      if (lesson.cards[i].type === "quiz") await user.click(screen.getByRole("button", { name: quiz.options[0] }));
      await user.keyboard("{ArrowRight}");
    }
  });

  it("renders the idea card's formula and Hebrew gloss, and isolates inline Hebrew", async () => {
    const idea = cardOf("idea");
    const withInline: Lesson = {
      ...lesson,
      cards: lesson.cards.map((c) => (c.type === "idea" ? { ...c, text: "Watch the impedance (עכבה) here." } : c)),
    };
    const user = userEvent.setup();
    render(<CardPlayer lesson={withInline} date="2026-11-26" onComplete={vi.fn()} onFlag={vi.fn()} />);
    await user.keyboard("{ArrowRight}");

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

  it("draws the plot and shows a placeholder for the widget", async () => {
    const { user } = setup();
    const plotAt = lesson.cards.findIndex((c) => c.type === "visual" && c.visual.kind === "plot");
    await goTo(user, plotAt);
    const svg = within(current()).getByRole("img", { name: /f\(t\).*t \(radians\)/i });
    const line = svg.querySelector("polyline")!;
    expect(line.getAttribute("points")!.trim().split(/\s+/)).toHaveLength(60);
    expect(within(svg).getByText("t (radians)")).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(within(current()).getByText("Interactive widget")).toBeInTheDocument();
    expect(within(current()).getByRole("heading", { name: "Fourier series" })).toBeInTheDocument();
  });

  it("opens deeper links in a new tab", async () => {
    const { user } = setup();
    await goTo(user, indexOf("quiz"));
    await user.click(screen.getByRole("button", { name: quiz.options[0] }));
    for (let i = indexOf("quiz"); i < total - 1; i++) await user.keyboard("{ArrowRight}");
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
    expect(screen.getByRole("link", { name: /close lesson/i })).toHaveAttribute("href", "/");
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", String(total));
  });

  it("removes the card that slid out once its exit ends", async () => {
    const { user } = setup();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getAllByRole("region")).toHaveLength(1));
  });
});

describe("swipeStep", () => {
  it("turns a drag into next, back or nothing", () => {
    expect(swipeStep(-120, 0)).toBe(1);
    expect(swipeStep(120, 0)).toBe(-1);
    expect(swipeStep(-30, -800)).toBe(1);
    expect(swipeStep(30, 800)).toBe(-1);
    expect(swipeStep(-30, -100)).toBe(0);
    expect(swipeStep(-5, -900)).toBe(0);
  });
});
