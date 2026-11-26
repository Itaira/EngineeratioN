import { describe, expect, it } from "vitest";
import { addDays, dayParts, daysBetween, daysLeftInMonth, isDateString, israelDate, longDay, monthKey, shortDay, weekdayName, weekStart } from "./time";

describe("time helpers", () => {
  it("isDateString accepts only real YYYY-MM-DD dates", () => {
    expect(isDateString("2026-11-26")).toBe(true);
    expect(isDateString("2028-02-29")).toBe(true);
    for (const bad of ["2026-02-30", "2026-13-01", "2026-1-01", "26-11-2026", "", "2026-11-26x", "../x"]) {
      expect(isDateString(bad)).toBe(false);
    }
    expect(isDateString(20261126 as unknown as string)).toBe(false);
  });
  it("israelDate uses Asia/Jerusalem", () => {
    expect(israelDate(new Date("2026-11-26T22:30:00Z"))).toBe("2026-11-27");
    expect(israelDate(new Date("2026-07-01T20:59:00Z"))).toBe("2026-07-01");
    expect(israelDate(new Date("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });
  it("israelDate defaults to now", () => {
    expect(israelDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("addDays crosses year and month boundaries, both directions", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-11-26", 0)).toBe("2026-11-26");
  });
  it("daysBetween is b - a", () => {
    expect(daysBetween("2026-11-26", "2026-12-01")).toBe(5);
    expect(daysBetween("2026-12-01", "2026-11-26")).toBe(-5);
    expect(daysBetween("2026-03-20", "2026-03-30")).toBe(10);
  });
  it("weekStart is the Sunday on or before", () => {
    expect(weekStart("2026-11-26")).toBe("2026-11-22");
    expect(weekStart("2026-11-22")).toBe("2026-11-22");
    expect(weekStart("2026-11-28")).toBe("2026-11-22");
    expect(weekStart("2027-01-01")).toBe("2026-12-27");
  });
  it("monthKey and daysLeftInMonth", () => {
    expect(monthKey("2026-11-26")).toBe("2026-11");
    expect(daysLeftInMonth("2026-11-26")).toBe(4);
    expect(daysLeftInMonth("2026-11-30")).toBe(0);
    expect(daysLeftInMonth("2028-02-01")).toBe(28);
  });
  it("shortDay reads a date as weekday, day and month, in Hebrew", () => {
    expect(shortDay("2026-11-26")).toBe("יום ה׳, 26 בנוב׳");
    expect(shortDay("2027-01-03")).toBe("יום א׳, 3 בינו׳");
  });
  it("longDay, weekdayName and dayParts name the day in Hebrew with Western digits", () => {
    expect(longDay("2026-11-26")).toBe("יום חמישי, 26 בנובמבר");
    expect(weekdayName("2026-11-26")).toBe("יום חמישי");
    expect(dayParts("2026-11-26")).toEqual({ weekday: "יום ה׳", day: "26", month: "נוב׳" });
  });
});
