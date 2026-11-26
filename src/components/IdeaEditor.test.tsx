import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Idea } from "@/lib/ideas/service";
import { IdeaEditor } from "./IdeaEditor";

const idea = (id: string, title: string, over: Partial<Idea> = {}): Idea => ({
  id,
  title,
  body: `${title} body`,
  createdAt: "2026-11-26T08:00:00.000Z",
  source: "manual",
  feedback: [],
  ...over,
});

const IDEAS = [
  idea("b", "Solar bench", { feedback: [{ at: "2026-11-26T09:00:00.000Z", text: "Who maintains it?" }] }),
  idea("a", "Smart pot", { source: "founder" }),
];

function view(over: Partial<Parameters<typeof IdeaEditor>[0]> = {}) {
  const props = {
    ideas: IDEAS,
    onCreate: vi.fn().mockResolvedValue([idea("c", "Desk fan"), ...IDEAS]),
    onUpdate: vi.fn().mockResolvedValue([idea("b", "Solar bench v2"), IDEAS[1]]),
    onDelete: vi.fn().mockResolvedValue([IDEAS[1]]),
    onStressTest: vi.fn().mockResolvedValue({ ok: true, text: "Test the price first." }),
    ...over,
  };
  render(<IdeaEditor {...props} />);
  return { ...props, user: userEvent.setup() };
}

const card = (title: string) => screen.getByRole("article", { name: title });

describe("IdeaEditor", () => {
  it("lists ideas in the order given, each with its feedback beneath it", () => {
    view();
    expect(screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual(["Solar bench", "Smart pot"]);
    expect(within(card("Solar bench")).getByText("Who maintains it?")).toBeInTheDocument();
    expect(within(card("Smart pot")).getByText(/Founder Mode/)).toBeInTheDocument();
  });

  it("creates an idea and shows the returned list", async () => {
    const { onCreate, user } = view();
    await user.click(screen.getByRole("button", { name: "New idea" }));
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Desk fan");
    await user.type(screen.getByRole("textbox", { name: "A few lines" }), "Quiet");
    await user.click(screen.getByRole("button", { name: "Save idea" }));
    expect(onCreate).toHaveBeenCalledWith("Desk fan", "Quiet");
    expect(await screen.findByRole("article", { name: "Desk fan" })).toBeInTheDocument();
  });

  it("does not save an idea without a title", async () => {
    const { onCreate, user } = view();
    await user.click(screen.getByRole("button", { name: "New idea" }));
    await user.type(screen.getByRole("textbox", { name: "Title" }), "   ");
    expect(screen.getByRole("button", { name: "Save idea" })).toBeDisabled();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("edits an idea in place", async () => {
    const { onUpdate, user } = view();
    await user.click(within(card("Solar bench")).getByRole("button", { name: "Edit" }));
    const title = within(card("Solar bench")).getByRole("textbox", { name: "Title" });
    await user.clear(title);
    await user.type(title, "Solar bench v2");
    await user.click(within(card("Solar bench")).getByRole("button", { name: "Save" }));
    expect(onUpdate).toHaveBeenCalledWith("b", "Solar bench v2", "Solar bench body");
    expect(await screen.findByRole("article", { name: "Solar bench v2" })).toBeInTheDocument();
  });

  it("deletes only on a second tap of the same button", async () => {
    const { onDelete, user } = view();
    await user.click(within(card("Solar bench")).getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(within(card("Solar bench")).getByRole("button", { name: "Tap again to delete" }));
    expect(onDelete).toHaveBeenCalledWith("b");
    expect(await screen.findAllByRole("article")).toHaveLength(1);
  });

  it("stress-tests an idea and shows the pushback under it", async () => {
    const { onStressTest, user } = view();
    await user.click(within(card("Smart pot")).getByRole("button", { name: "Stress-test" }));
    expect(onStressTest).toHaveBeenCalledWith("a");
    expect(await within(card("Smart pot")).findByText("Test the price first.")).toBeInTheDocument();
  });

  it.each([
    ["daily-cap", "You've used today's 30 questions"],
    ["monthly-ceiling", "Paused until next month to stay under your $15 limit"],
    ["no-api-key", "No API key is set yet"],
    ["error", /Couldn't stress-test/],
  ] as const)("explains a %s refusal", async (reason, text) => {
    const { user } = view({ onStressTest: vi.fn().mockResolvedValue({ ok: false, reason }) });
    await user.click(within(card("Smart pot")).getByRole("button", { name: "Stress-test" }));
    expect(await within(card("Smart pot")).findByRole("alert")).toHaveTextContent(text);
  });

  it("shows an empty state with no ideas", () => {
    view({ ideas: [] });
    expect(screen.getByText(/No ideas yet/)).toBeInTheDocument();
  });
});
