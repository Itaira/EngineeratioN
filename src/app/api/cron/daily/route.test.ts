// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleDrop } from "@/test/fixtures/sample-drop";

const buildDrop = vi.fn();
vi.mock("@/lib/drop/build", () => ({ buildDrop: (...args: unknown[]) => buildDrop(...args) }));
vi.mock("@/lib/store", async (orig) => {
  const { MemoryStore } = await import("@/lib/store/memory-store");
  const store = new MemoryStore();
  return { ...(await orig<typeof import("@/lib/store")>()), getStore: () => store };
});

const { GET, maxDuration } = await import("./route");

const url = "http://localhost/api/cron/daily";
const withAuth = (value: string) => new Request(url, { headers: { Authorization: value } });

beforeEach(() => {
  buildDrop.mockReset();
  buildDrop.mockResolvedValue({ ...sampleDrop, wider: { status: "failed", error: "boom" } });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/cron/daily", () => {
  it("allows up to 300 seconds", () => {
    expect(maxDuration).toBe(300);
  });

  it("returns 401 without the bearer token, or with a wrong one", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect((await GET(new Request(url))).status).toBe(401);
    expect((await GET(withAuth("Bearer wrong"))).status).toBe(401);
    expect((await GET(withAuth("Bearer s3cret-and-more"))).status).toBe(401);
    expect((await GET(withAuth("s3cret"))).status).toBe(401);
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("returns 401 for every request when CRON_SECRET is unset", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(new Request(url))).status).toBe(401);
    expect((await GET(withAuth("Bearer "))).status).toBe(401);
    expect((await GET(withAuth("Bearer undefined"))).status).toBe(401);
    expect(buildDrop).not.toHaveBeenCalled();
  });

  it("builds the drop and returns the date, section statuses and whether there is a quest", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await GET(withAuth("Bearer s3cret"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      date: "2026-11-26",
      statuses: { spark: "ok", wider: "failed", signal: "ok", founder: "ok" },
      quest: true,
    });
    expect(buildDrop).toHaveBeenCalledOnce();
    const deps = buildDrop.mock.calls[0][0] as { ai: unknown; store: unknown; now: Date };
    expect(deps.now).toBeInstanceOf(Date);
    expect(deps.ai).toHaveProperty("structured");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("wider: boom"));
    warn.mockRestore();
  });
});
