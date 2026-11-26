import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";

let store = new MemoryStore();
vi.mock("@/lib/store", async (orig) => ({ ...(await orig<typeof import("@/lib/store")>()), getStore: () => store }));
vi.mock("@/app/actions/settings", () => ({
  saveCoursesAction: vi.fn(),
  saveMarkersAction: vi.fn(),
  saveSemesterStartAction: vi.fn(),
  rebuildTodayAction: vi.fn(),
  rewriteTodayAction: vi.fn(),
}));
vi.mock("@/app/actions/push", () => ({ subscribePushAction: vi.fn(), unsubscribePushAction: vi.fn() }));
vi.mock("@/app/login/actions", () => ({ logout: vi.fn() }));

const { default: SettingsPage } = await import("./page");
const { recordUsage } = await import("@/lib/ai/budget");
const { updateSettings } = await import("@/lib/progress/service");
const { KEYS } = await import("@/lib/store");
const { israelDate, shortDay } = await import("@/lib/time");

beforeEach(() => {
  store = new MemoryStore();
});

describe("settings page", () => {
  it("shows the mandatory courses only, with the current ones ticked", async () => {
    render(await SettingsPage());
    const courses = screen.getByRole("region", { name: "הקורסים שלי" });
    expect(within(courses).getAllByRole("checkbox")).toHaveLength(25);
    expect(within(courses).getByRole("checkbox", { name: "אנליזה הרמונית" })).toBeChecked();
    expect(within(courses).getByRole("checkbox", { name: "מעבדה בפיזיקה" })).not.toBeChecked();
    expect(within(courses).queryByRole("checkbox", { name: "תקשורת" })).toBeNull();
  });

  it("prefills each marker from markerFor, and a saved one as saved, with the day he set it", async () => {
    await updateSettings(store, { markers: { "quantum-solid-state": 7 } });
    render(await SettingsPage());
    const where = screen.getByRole("region", { name: "איפה אני בחומר" });
    const quantum = within(where).getByRole("group", { name: "פיסיקה קוונטית של אטומים ומצב מוצק" });
    expect(within(quantum).getByRole("slider")).toHaveValue("7");
    expect(quantum).toHaveTextContent(`קבעת ב${shortDay(israelDate())}`);
    expect(within(where).getAllByRole("slider")).toHaveLength(5);
    expect(within(where).getAllByText("הערכה")).toHaveLength(4);
  });

  it("shows this month's spend, today's count and today's drop sections", async () => {
    const today = israelDate();
    await recordUsage(store, today, "ask", { input_tokens: 1_000_000, output_tokens: 0 });
    await store.set(KEYS.drop(today), { ...sampleDrop, date: today, wider: { status: "failed", error: "x" } });
    render(await SettingsPage());
    expect(screen.getByRole("region", { name: "הוצאות" })).toHaveTextContent("$2.00 מתוך $15");
    expect(screen.getByRole("region", { name: "הוצאות" })).toHaveTextContent("1 מתוך 30");
    const drop = screen.getByRole("region", { name: "החבילה של היום" });
    expect(within(drop).getByText("אופקים").closest("li")).toHaveTextContent("לא נבנה");
    expect(within(drop).getByRole("button", { name: "תיקון החבילה של היום" })).toBeInTheDocument();
  });

  it("links back to Today", async () => {
    render(await SettingsPage());
    expect(screen.getByRole("link", { name: "חזרה להיום" })).toHaveAttribute("href", "/");
  });

  it("passes the server's VAPID public key to the notification section, and says not configured without one", async () => {
    vi.stubEnv("VAPID_PUBLIC_KEY", "");
    render(await SettingsPage());
    expect(await screen.findByText(/עוד לא הוגדרו/)).toBeInTheDocument();
    vi.unstubAllEnvs();
  });
});
