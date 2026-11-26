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
const { getStore, KEYS } = await import("@/lib/store");
const { israelDate } = await import("@/lib/time");
const { BUILD_LOCK_STALE_MS } = await import("@/lib/drop/build-lock");
const lockKey = () => KEYS.building(israelDate());

const url = "http://localhost/api/cron/daily";
const withAuth = (value: string) => new Request(url, { headers: { Authorization: value } });

beforeEach(() => {
  buildDrop.mockReset();
  buildDrop.mockResolvedValue({ ...sampleDrop, wider: { status: "failed", error: "boom" } });
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await getStore().set(lockKey(), null);
  await getStore().set(KEYS.buildRuns(israelDate()), null);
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

  it("skips with 200 and makes no model calls while a fresh build lock is held", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const held = Date.now();
    await getStore().set(lockKey(), held);
    const res = await GET(withAuth("Bearer s3cret"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ date: israelDate(), skipped: "build in progress" });
    expect(buildDrop).not.toHaveBeenCalled();
    expect(await getStore().get(lockKey())).toBe(held);
  });

  it("builds when the lock is stale, and clears it afterwards", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await getStore().set(lockKey(), Date.now() - BUILD_LOCK_STALE_MS - 1);
    const res = await GET(withAuth("Bearer s3cret"));
    expect(res.status).toBe(200);
    expect(buildDrop).toHaveBeenCalledOnce();
    expect(await getStore().get(lockKey())).toBeNull();
    vi.mocked(console.warn).mockRestore();
  });

  it("clears the lock when the build throws", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    let heldDuringBuild: unknown = null;
    buildDrop.mockImplementation(async () => {
      heldDuringBuild = await getStore().get(lockKey());
      throw new Error("store down");
    });
    await expect(GET(withAuth("Bearer s3cret"))).rejects.toThrow("store down");
    expect(heldDuringBuild).toEqual(expect.any(Number));
    expect(await getStore().get(lockKey())).toBeNull();
  });

  it("skips with 200 and makes no model calls once the day's retry limit is reached", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    await getStore().set(KEYS.buildRuns(israelDate()), 4);
    const res = await GET(withAuth("Bearer s3cret"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ date: israelDate(), skipped: "retry limit reached" });
    expect(buildDrop).not.toHaveBeenCalled();
  });
});
