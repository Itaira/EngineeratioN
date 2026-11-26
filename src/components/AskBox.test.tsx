import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskBox } from "./AskBox";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

function streamOf(...chunks: string[]): Response {
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(c) {
        for (const ch of chunks) c.enqueue(enc.encode(ch));
        c.close();
      },
    }),
    { status: 200 },
  );
}
const json = (body: unknown, status: number) => new Response(JSON.stringify(body), { status });

async function open(gate: Parameters<typeof AskBox>[0]["gate"] = { remaining: 30 }) {
  const user = userEvent.setup();
  render(<AskBox date="2026-11-26" section="spark" gate={gate} />);
  await user.click(screen.getByRole("button", { name: "Ask about this" }));
  return user;
}

describe("AskBox", () => {
  it("is a single collapsed button until pressed", async () => {
    render(<AskBox date="2026-11-26" section="spark" gate={{ remaining: 30 }} />);
    expect(screen.getByRole("button", { name: "Ask about this" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("streams the answer and drops the counter by one", async () => {
    fetchMock.mockResolvedValue(streamOf("Odd ", "harmonics ", "only."));
    const user = await open();
    expect(screen.getByText("30 left today")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Your question" }), "Why odd?");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText("Odd harmonics only.")).toBeInTheDocument();
    expect(screen.getByText("29 left today")).toBeInTheDocument();
    // Compliance A3: an answer the model wrote carries the AI-written label.
    expect(screen.getByText("AI-written")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ date: "2026-11-26", section: "spark", question: "Why odd?", history: [] });
  });

  it("sends the earlier turns as history and keeps the conversation", async () => {
    fetchMock.mockResolvedValueOnce(streamOf("First answer.")).mockResolvedValueOnce(streamOf("Second answer."));
    const user = await open();
    const box = screen.getByRole("textbox", { name: "Your question" });
    await user.type(box, "one");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByText("First answer.");
    await user.type(box, "two");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByText("Second answer.");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).history).toEqual([
      { role: "user", content: "one" },
      { role: "assistant", content: "First answer." },
    ]);
    expect(screen.getByText("First answer.")).toBeInTheDocument();
  });

  it("shows the monthly-ceiling message when the server answers 429", async () => {
    fetchMock.mockResolvedValue(json({ reason: "monthly-ceiling" }, 429));
    const user = await open();
    await user.type(screen.getByRole("textbox", { name: "Your question" }), "hi");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText("Paused to stay under your $15 monthly limit")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("shows the daily-cap message when the server answers 429", async () => {
    fetchMock.mockResolvedValue(json({ reason: "daily-cap" }, 429));
    const user = await open();
    await user.type(screen.getByRole("textbox", { name: "Your question" }), "hi");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText("You've used today's 30 questions")).toBeInTheDocument();
  });

  it("shows the pause message at once when the page rendered already paused", async () => {
    await open({ paused: "daily-cap" });
    expect(screen.getByText("You've used today's 30 questions")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("says when no API key is set (503)", async () => {
    fetchMock.mockResolvedValue(json({ reason: "no-api-key" }, 503));
    const user = await open();
    await user.type(screen.getByRole("textbox", { name: "Your question" }), "hi");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText("No API key is set yet")).toBeInTheDocument();
  });

  it("shows a retry line for other failures and keeps the question", async () => {
    fetchMock.mockResolvedValue(json({ error: "boom" }, 500));
    const user = await open();
    await user.type(screen.getByRole("textbox", { name: "Your question" }), "keep me");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    expect(await screen.findByText(/Try again/)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Your question" })).toHaveValue("keep me");
    expect(screen.getByText("30 left today")).toBeInTheDocument();
  });

  it("limits the question to 500 characters", async () => {
    await open();
    expect(screen.getByRole("textbox", { name: "Your question" })).toHaveAttribute("maxlength", "500");
  });

  it("does not send an empty question", async () => {
    await open();
    expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it("sends at most six history items, so the 13th question in a session still succeeds", async () => {
    fetchMock.mockImplementation(async () => streamOf("ok"));
    const user = await open();
    const box = screen.getByRole("textbox", { name: "Your question" });
    for (let n = 1; n <= 13; n++) {
      await user.type(box, `q${n}`);
      await user.click(screen.getByRole("button", { name: "Ask" }));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(n));
      await waitFor(() => expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled());
      await waitFor(() => expect(box).toHaveValue(""));
    }
    const histories = fetchMock.mock.calls.map((c) => JSON.parse(c[1].body).history as unknown[]);
    expect(Math.max(...histories.map((h) => h.length))).toBe(6);
    expect(histories[12]).toHaveLength(6);
    expect(screen.queryByText(/Try again/)).toBeNull();
    expect(screen.getAllByText("ok")).toHaveLength(13);
  });

  it("cuts a long earlier answer to 2,000 characters in the history it sends", async () => {
    fetchMock.mockResolvedValueOnce(streamOf("a".repeat(3000))).mockResolvedValueOnce(streamOf("ok"));
    const user = await open();
    const box = screen.getByRole("textbox", { name: "Your question" });
    await user.type(box, "one");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await waitFor(() => expect(box).toHaveValue(""));
    await user.type(box, "two");
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const history = JSON.parse(fetchMock.mock.calls[1][1].body).history;
    expect(history[1].content).toHaveLength(2000);
  });
});
