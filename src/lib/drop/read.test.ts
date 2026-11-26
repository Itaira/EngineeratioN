import { describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import { KEYS } from "@/lib/store";
import { MemoryStore } from "@/lib/store/memory-store";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { getDrop, latestDrop, latestSparkBefore, listDrops, pastTitles } from "./read";

if (sampleDrop.spark.status !== "ok" || sampleDrop.wider.status !== "ok") throw new Error("fixture must be ok");
const sparkLesson = sampleDrop.spark.data;
const widerLesson = sampleDrop.wider.data;

/** The sample drop moved to another date, with its own titles so ordering is visible. */
function dropOn(date: string, over: Partial<Drop> = {}): Drop {
  return {
    ...sampleDrop,
    date,
    spark: { status: "ok", data: { ...sparkLesson, title: `Spark ${date}` } },
    wider: { status: "ok", data: { ...widerLesson, title: `Wider ${date}` } },
    founder: {
      status: "ok",
      data: { kind: "problem", title: `Problem ${date}`, scenario: "s", question: "q" },
    },
    ...over,
  };
}

async function storeWith(...drops: Drop[]): Promise<MemoryStore> {
  const store = new MemoryStore();
  for (const d of drops) await store.set(KEYS.drop(d.date), d);
  return store;
}

describe("getDrop", () => {
  it("returns the stored drop, or null when there is none", async () => {
    const store = await storeWith(sampleDrop);
    // Compared after a JSON round trip, which is what storage does (-0 becomes 0).
    expect(await getDrop(store, "2026-11-26")).toEqual(JSON.parse(JSON.stringify(sampleDrop)));
    expect(await getDrop(store, "2026-11-25")).toBeNull();
  });

  it("treats a stored value that is not a valid drop as missing", async () => {
    const store = new MemoryStore();
    await store.set(KEYS.drop("2026-11-26"), { date: "2026-11-26", spark: "garbage" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await getDrop(store, "2026-11-26")).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe("latestDrop", () => {
  it("returns today's drop when it exists", async () => {
    const store = await storeWith(dropOn("2026-11-26"), dropOn("2026-11-28"));
    expect((await latestDrop(store, "2026-11-28"))!.date).toBe("2026-11-28");
  });

  it("falls back to the newest of the previous 14 days", async () => {
    const store = await storeWith(dropOn("2026-11-20"), dropOn("2026-11-26"));
    expect((await latestDrop(store, "2026-11-28"))!.date).toBe("2026-11-26");
  });

  it("looks back 14 days and no further, and never forward", async () => {
    const store = await storeWith(dropOn("2026-11-14"), dropOn("2026-11-29"));
    expect((await latestDrop(store, "2026-11-28"))!.date).toBe("2026-11-14");
    const older = await storeWith(dropOn("2026-11-13"), dropOn("2026-11-29"));
    expect(await latestDrop(older, "2026-11-28")).toBeNull();
  });
});

describe("listDrops", () => {
  it("lists every drop newest first with its Spark and Wider World titles", async () => {
    const store = await storeWith(
      dropOn("2026-11-24"),
      dropOn("2026-11-26", { wider: { status: "failed", error: "boom" } }),
      dropOn("2026-10-01"),
    );
    await store.set(KEYS.progress, { other: "keys are ignored" });
    expect(await listDrops(store)).toEqual([
      { date: "2026-11-26", sparkTitle: "Spark 2026-11-26", widerTitle: null },
      { date: "2026-11-24", sparkTitle: "Spark 2026-11-24", widerTitle: "Wider 2026-11-24" },
      { date: "2026-10-01", sparkTitle: "Spark 2026-10-01", widerTitle: "Wider 2026-10-01" },
    ]);
  });
});

describe("pastTitles", () => {
  it("returns up to limit titles of a section, newest first, skipping failed sections", async () => {
    const store = await storeWith(
      dropOn("2026-11-23"),
      dropOn("2026-11-24", { spark: { status: "failed", error: "boom" } }),
      dropOn("2026-11-25"),
      dropOn("2026-11-26"),
    );
    expect(await pastTitles(store, "spark", 2)).toEqual(["Spark 2026-11-26", "Spark 2026-11-25"]);
    expect(await pastTitles(store, "spark", 10)).toEqual([
      "Spark 2026-11-26",
      "Spark 2026-11-25",
      "Spark 2026-11-23",
    ]);
    expect(await pastTitles(store, "wider", 1)).toEqual(["Wider 2026-11-26"]);
  });

  it("uses the teardown lesson title or the problem title for founder", async () => {
    const teardown = {
      ...sparkLesson,
      section: "founder" as const,
      title: "How Mobileye bet on one camera",
    };
    const store = await storeWith(
      dropOn("2026-11-25", { founder: { status: "ok", data: { kind: "teardown", company: "Mobileye", lesson: teardown } } }),
      dropOn("2026-11-26"),
    );
    expect(await pastTitles(store, "founder", 60)).toEqual(["Problem 2026-11-26", "How Mobileye bet on one camera"]);
  });

  it("is empty when nothing is stored", async () => {
    expect(await pastTitles(new MemoryStore(), "spark", 30)).toEqual([]);
  });
});

describe("latestSparkBefore", () => {
  it("returns the newest earlier drop whose Spark is ok, skipping failed ones and later dates", async () => {
    const failed = { status: "failed" as const, error: "x" };
    const store = await storeWith(
      dropOn("2026-11-20"),
      dropOn("2026-11-23"),
      dropOn("2026-11-25", { spark: failed }),
      dropOn("2026-11-26", { spark: failed }),
      dropOn("2026-11-27"),
    );
    expect(await latestSparkBefore(store, "2026-11-26")).toEqual({ date: "2026-11-23", title: "Spark 2026-11-23" });
  });

  it("is null when no earlier Spark exists", async () => {
    const store = await storeWith(dropOn("2026-11-26"));
    expect(await latestSparkBefore(store, "2026-11-26")).toBeNull();
  });
});
