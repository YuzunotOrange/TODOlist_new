import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  compareDateKeys,
  daysInMonth,
  displayDate,
  getDateParts,
  isValidTimeZone,
  keyForMonthDay,
  monthLabel,
  todayKey,
  utcOffsetLabel,
  weekdayForKey,
} from "./date";

describe("isValidTimeZone", () => {
  it("accepts real IANA names", () => {
    expect(isValidTimeZone("Asia/Tokyo")).toBe(true);
    expect(isValidTimeZone("America/New_York")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
  });

  it("rejects partial or garbage input", () => {
    expect(isValidTimeZone("Asia/")).toBe(false);
    expect(isValidTimeZone("Nope/Nowhere")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});

describe("getDateParts", () => {
  const instant = new Date("2026-07-16T02:00:00Z");

  it("resolves the local date for the given timezone", () => {
    expect(getDateParts(instant, "Asia/Tokyo").dateKey).toBe("2026-07-16");
    expect(getDateParts(instant, "America/New_York").dateKey).toBe("2026-07-15");
  });

  it("returns weekday in uppercase", () => {
    expect(getDateParts(instant, "Asia/Tokyo").weekday).toBe("THURSDAY");
  });

  it("falls back to UTC instead of throwing on an invalid timezone", () => {
    expect(getDateParts(instant, "Asia/").dateKey).toBe("2026-07-16");
    expect(() => getDateParts(instant, "complete garbage")).not.toThrow();
  });
});

describe("todayKey", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-16T23:30:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("crosses the date line per timezone", () => {
    expect(todayKey("UTC")).toBe("2026-07-16");
    expect(todayKey("Asia/Tokyo")).toBe("2026-07-17");
    expect(todayKey("America/New_York")).toBe("2026-07-16");
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-07-31", 1)).toBe("2026-08-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
});

describe("compareDateKeys", () => {
  it("orders ISO date keys chronologically", () => {
    expect(compareDateKeys("2026-07-15", "2026-07-16")).toBeLessThan(0);
    expect(compareDateKeys("2026-07-16", "2026-07-16")).toBe(0);
    expect(compareDateKeys("2027-01-01", "2026-12-31")).toBeGreaterThan(0);
  });
});

describe("calendar helpers", () => {
  it("daysInMonth respects leap years", () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 7)).toBe(31);
  });

  it("keyForMonthDay zero-pads", () => {
    expect(keyForMonthDay(2026, 7, 5)).toBe("2026-07-05");
    expect(keyForMonthDay(2026, 12, 31)).toBe("2026-12-31");
  });

  it("displayDate uses dots", () => {
    expect(displayDate("2026-07-16")).toBe("2026.07.16");
  });

  it("weekdayForKey returns the short uppercase day", () => {
    expect(weekdayForKey("2026-07-16")).toBe("THU");
    expect(weekdayForKey("2026-07-19")).toBe("SUN");
  });

  it("monthLabel formats the dial heading", () => {
    expect(monthLabel(2026, 7)).toBe("JULY 2026");
  });
});

describe("utcOffsetLabel", () => {
  it("formats known offsets", () => {
    expect(utcOffsetLabel("Asia/Tokyo")).toBe("(UTC+09:00)");
    expect(utcOffsetLabel("UTC")).toMatch(/UTC/);
  });

  it("returns empty string for invalid zones", () => {
    expect(utcOffsetLabel("Asia/")).toBe("");
  });
});
