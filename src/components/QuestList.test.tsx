import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Quest } from "@/lib/content/schema";
import type { QuestStatus } from "@/lib/quests/service";
import { QuestList } from "./QuestList";

const quest = (id: string, title: string, status: QuestStatus): Quest & { status: QuestStatus } => ({
  id,
  title,
  why: `Why ${title}`,
  steps: [`${title} step one`, `${title} step two`],
  resumeBullet: `Built ${title} with care and tests`,
  category: "tool",
  source: "seed",
  status,
});

const QUESTS = [quest("seed/a", "Alpha", "todo"), quest("seed/b", "Bravo", "doing"), quest("seed/c", "Charlie", "done")];

function view(onSetStatus = vi.fn().mockResolvedValue(undefined)) {
  render(<QuestList quests={QUESTS} onSetStatus={onSetStatus} />);
  return { onSetStatus, user: userEvent.setup() };
}

const card = (title: string) => screen.getByRole("article", { name: title });

describe("QuestList", () => {
  it("filters by status, starting on To do, with a count on each filter", async () => {
    const { user } = view();
    expect(screen.getByRole("button", { name: /לביצוע 1/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("article", { name: "Alpha" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Bravo" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /בתהליך 1/ }));
    expect(card("Bravo")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Alpha" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /הושלם 1/ }));
    expect(card("Charlie")).toBeInTheDocument();
  });

  it("cycles a quest's status on tap: to do, doing, done, to do", async () => {
    const { onSetStatus, user } = view();
    const status = () => within(card("Alpha")).getByRole("button", { name: /סטטוס/ });
    expect(status()).toHaveTextContent("לביצוע");
    await user.click(status());
    expect(onSetStatus).toHaveBeenLastCalledWith("seed/a", "doing");
    expect(status()).toHaveTextContent("בתהליך");
    await user.click(status());
    expect(onSetStatus).toHaveBeenLastCalledWith("seed/a", "done");
    expect(status()).toHaveTextContent("הושלם");
    await user.click(status());
    expect(onSetStatus).toHaveBeenLastCalledWith("seed/a", "todo");
    expect(screen.getByRole("button", { name: /לביצוע 1/ })).toBeInTheDocument();
  });

  it("celebrates a finished quest and adds its line to the resume panel", async () => {
    const { user } = view();
    const panel = screen.getByRole("region", { name: /שורות לקורות החיים/ });
    expect(within(panel).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Built Charlie with care and tests"]);
    await user.click(screen.getByRole("button", { name: /בתהליך 1/ }));
    await user.click(within(card("Bravo")).getByRole("button", { name: /סטטוס/ }));
    expect(await screen.findByText(/המשימה הושלמה/)).toBeInTheDocument();
    expect(within(panel).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Built Bravo with care and tests",
      "Built Charlie with care and tests",
    ]);
  });

  it("puts the status back and says so when saving fails", async () => {
    const { user } = view(vi.fn().mockRejectedValue(new Error("boom")));
    await user.click(within(card("Alpha")).getByRole("button", { name: /סטטוס/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/השינוי לא נשמר/);
    expect(within(card("Alpha")).getByRole("button", { name: /סטטוס/ })).toHaveTextContent("לביצוע");
  });

  it("shows the steps on demand", async () => {
    const { user } = view();
    const toggle = within(card("Alpha")).getByRole("button", { name: /שלבים/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Alpha step one")).toBeNull();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Alpha step one")).toBeInTheDocument();
    expect(screen.getByText("Why Alpha")).toBeInTheDocument();
  });

  it("copies every resume line and confirms it", async () => {
    const { user } = view();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await user.click(screen.getByRole("button", { name: "העתקת הכול" }));
    expect(writeText).toHaveBeenCalledWith("• Built Charlie with care and tests");
    expect(await screen.findByText("הועתק")).toBeInTheDocument();
  });

  it("says when copying fails", async () => {
    const { user } = view();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    await user.click(screen.getByRole("button", { name: "העתקת הכול" }));
    expect(await screen.findByText(/ההעתקה נכשלה/)).toBeInTheDocument();
  });

  it("invites him to finish a quest when there are no resume lines yet", () => {
    render(<QuestList quests={[quest("seed/a", "Alpha", "todo")]} onSetStatus={vi.fn()} />);
    const panel = screen.getByRole("region", { name: /שורות לקורות החיים/ });
    expect(within(panel).getByText(/מסיימים משימה/)).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: "העתקת הכול" })).toBeNull();
  });
});
