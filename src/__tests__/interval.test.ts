import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleEvery } from "../utils/interval.js";

describe("scheduleEvery", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-24T10:07:00Z") });
  });
  afterEach(() => vi.useRealTimers());

  function minutesFired(every: number, hours: number): number[] {
    const start = Date.now();
    const fired: number[] = [];
    const timer = scheduleEvery(every, () =>
      fired.push((Date.now() - start) / 60_000),
    );
    vi.advanceTimersByTime(hours * 3_600_000);
    clearInterval(timer);
    return fired;
  }

  it("keeps the same gap across the top of the hour", () => {
    expect(minutesFired(40, 3)).toEqual([40, 80, 120, 160]);
  });

  it("honours intervals longer than an hour and fractional ones", () => {
    expect(minutesFired(90, 5)).toEqual([90, 180, 270]);
    expect(minutesFired(2.5, 0.2)).toEqual([2.5, 5, 7.5, 10]);
  });
});
