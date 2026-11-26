import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
const submit = vi.fn();
vi.mock("@/app/actions/founder", () => ({ submitFounderAnswer: (...a: unknown[]) => submit(...a) }));

const { default: FounderPage } = await import("./page");
const open = (date: string) => FounderPage({ params: Promise.resolve({ date }), searchParams: Promise.resolve({}) });
const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

beforeEach(async () => {
  store = new MemoryStore();
  submit.mockReset();
  await store.set(KEYS.drop("2026-11-26"), sampleDrop);
});

describe("founder page", () => {
  it("shows a problem's scenario and question with a text box", async () => {
    render(await open("2026-11-26"));
    expect(screen.getByText("The thirsty greenhouse")).toBeInTheDocument();
    expect(screen.getByText(/runs twelve greenhouses/)).toBeInTheDocument();
    expect(screen.getByText(/What would you measure/)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Your answer" })).toHaveAttribute("maxlength", "1000");
  });

  it("submits the answer for the page's date, then shows the pushback and a link to Ideas", async () => {
    submit.mockResolvedValue({ ok: true, pushback: "Who is the customer?" });
    const user = userEvent.setup();
    render(await open("2026-11-26"));
    await user.type(screen.getByRole("textbox", { name: "Your answer" }), "Soil sensors");
    await user.click(screen.getByRole("button", { name: "Get pushback" }));
    expect(await screen.findByText("Who is the customer?")).toBeInTheDocument();
    expect(submit).toHaveBeenCalledWith("2026-11-26", "Soil sensors");
    expect(screen.getByRole("link", { name: "See it in Ideas" })).toHaveAttribute("href", "/ideas");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("explains a pause and keeps the answer", async () => {
    submit.mockResolvedValue({ ok: false, reason: "monthly-ceiling" });
    const user = userEvent.setup();
    render(await open("2026-11-26"));
    await user.type(screen.getByRole("textbox", { name: "Your answer" }), "keep");
    await user.click(screen.getByRole("button", { name: "Get pushback" }));
    expect(await screen.findByText("Paused until next month to stay under your $15 limit")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Your answer" })).toHaveValue("keep");
  });

  it("shows a retry line when the call fails", async () => {
    submit.mockResolvedValue({ ok: false, reason: "error" });
    const user = userEvent.setup();
    render(await open("2026-11-26"));
    await user.type(screen.getByRole("textbox", { name: "Your answer" }), "x");
    await user.click(screen.getByRole("button", { name: "Get pushback" }));
    expect(await screen.findByText(/try again/)).toBeInTheDocument();
  });

  it("does not offer the form again once the section is done", async () => {
    await store.set(KEYS.progress, { completed: { "2026-11-26:founder": { at: "2026-11-26" } } });
    render(await open("2026-11-26"));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("link", { name: "See it in Ideas" })).toBeInTheDocument();
  });

  it("links a teardown to its lesson", async () => {
    if (sampleDrop.wider.status !== "ok") throw new Error("fixture");
    const teardown: Drop = {
      ...sampleDrop,
      founder: { status: "ok", data: { kind: "teardown", company: "Mobileye", lesson: { ...sampleDrop.wider.data, section: "founder" } } },
    };
    await store.set(KEYS.drop("2026-11-26"), teardown);
    render(await open("2026-11-26"));
    expect(screen.getByText("Mobileye")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start the teardown" })).toHaveAttribute("href", "/lesson/2026-11-26/founder");
  });

  it("is not found for an unknown date, a malformed date or a failed section", async () => {
    await expect(open("2026-11-20")).rejects.toMatchObject(NOT_FOUND);
    await expect(open("nope")).rejects.toMatchObject(NOT_FOUND);
    await store.set(KEYS.drop("2026-11-26"), { ...sampleDrop, founder: { status: "failed", error: "x" } });
    await expect(open("2026-11-26")).rejects.toMatchObject(NOT_FOUND);
  });
});
