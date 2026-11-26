// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BUILD_LOCK_STALE_MS } from "@/lib/drop/build-lock";
import { maxDuration } from "./route";

const config = JSON.parse(readFileSync(path.join(process.cwd(), "vercel.json"), "utf8"));
const minuteOfDay = (cron: string) => {
  const [m, h] = cron.split(" ").map(Number);
  return h * 60 + m;
};

describe("vercel.json", () => {
  it("runs the build at 05:00 and the repair at 05:30 Israel time, both on the cron route", () => {
    expect(config.schedules["daily-drop"]).toMatchObject({ schedule: "0 5 * * *", timezone: "Asia/Jerusalem", path: "/api/cron/daily" });
    expect(config.schedules["daily-drop-repair"]).toMatchObject({ schedule: "30 5 * * *", timezone: "Asia/Jerusalem", path: "/api/cron/daily" });
  });

  it("leaves room for 15 minutes of jitter, the full route limit and the stale lock between the two runs", () => {
    const gap = minuteOfDay(config.schedules["daily-drop-repair"].schedule) - minuteOfDay(config.schedules["daily-drop"].schedule);
    expect(gap * 60_000).toBeGreaterThanOrEqual(15 * 60_000 + maxDuration * 1000);
    expect(gap * 60_000).toBeGreaterThan(BUILD_LOCK_STALE_MS);
  });

  it("runs functions in Frankfurt, near the store and the user", () => {
    expect(config.regions).toEqual(["fra1"]);
  });
});
