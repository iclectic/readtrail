import { calculateStreak, readingCalendar, uniqueReadingDays } from "../../src/domain/streaks";

describe("streaks", () => {
  test("uniqueReadingDays normalises timestamps", () => {
    const days = uniqueReadingDays([
      "2026-03-01T08:00:00.000Z",
      "2026-03-01T22:00:00.000Z",
      "2026-03-02T01:00:00.000Z",
    ]);
    expect(days.size).toBeGreaterThanOrEqual(2);
  });

  test("calculateStreak counts consecutive days and allows today gap", () => {
    const now = new Date("2026-03-05T15:00:00.000Z");
    // Build local day keys relative to `now` by using local midday dates
    const day = (offset: number) => {
      const d = new Date(now);
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() + offset);
      return d.toISOString();
    };

    const timestamps = [day(-1), day(-2), day(-3)];
    const streak = calculateStreak(timestamps, now);
    expect(streak.current).toBe(3);
    expect(streak.longest).toBeGreaterThanOrEqual(3);
  });

  test("readingCalendar counts per day in month", () => {
    const now = new Date(2026, 2, 10, 12);
    const stamps = [
      new Date(2026, 2, 1, 9).toISOString(),
      new Date(2026, 2, 1, 18).toISOString(),
      new Date(2026, 2, 2, 9).toISOString(),
    ];
    const cal = readingCalendar(stamps, now.getFullYear(), 3);
    expect(Object.values(cal).reduce((a, b) => a + b, 0)).toBe(3);
  });
});

describe("activityGrid", () => {
  const { activityGrid } = require("../../src/domain/streaks") as typeof import("../../src/domain/streaks");
  // Wednesday 15 Jan 2025, local time.
  const now = new Date(2025, 0, 15, 12);

  it("builds Monday-first columns ending in the current week", () => {
    const grid = activityGrid([], 4, now);
    expect(grid).toHaveLength(4);
    expect(grid[3]![0]!.key).toBe("2025-01-13");
    expect(grid[3]![2]!.key).toBe("2025-01-15");
    expect(grid[3]![3]!.inRange).toBe(false);
    expect(grid[0]![0]!.key).toBe("2024-12-23");
  });

  it("scales levels to the busiest day and ignores the future", () => {
    const stamp = (d: number, h = 9) => new Date(2025, 0, d, h).toISOString();
    const grid = activityGrid(
      [stamp(14), stamp(14, 10), stamp(14, 11), stamp(14, 12), stamp(13), stamp(20)],
      1,
      now
    );
    const week = grid[0]!;
    expect(week[1]!.count).toBe(4);
    expect(week[1]!.level).toBe(4);
    expect(week[0]!.level).toBe(1);
    expect(week[6]!.count).toBe(0);
  });
});
