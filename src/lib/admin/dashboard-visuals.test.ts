import { describe, expect, it } from "vitest";
import { dashboardPercent, summarizeActivity } from "./dashboard-visuals";

describe("dashboard chart presentation", () => {
  const days = Array.from({length:7},(_,index)=>({date:"2026-12-"+(19+index),count:[0,2,1,4,0,3,8][index]}));
  it("derives the seven-day total, average and integer axis from actual orders", () => {
    const result=summarizeActivity(days,7);
    expect(result.total).toBe(18);
    expect(result.peak).toBe(8);
    expect(result.average).toBeCloseTo(18/7);
    expect(result.ticks).toEqual([8,6,4,2,0]);
    expect(result.scale).toBe(8);
  });
  it("filters the three latest days without changing their recorded counts", () => {
    const result=summarizeActivity(days,3);
    expect(result.days).toEqual(days.slice(-3));
    expect(result.total).toBe(11);
    expect(result.average).toBeCloseTo(11/3);
  });
  it("supports empty and zero activity without dividing by zero", () => {
    expect(summarizeActivity([],7)).toMatchObject({total:0,peak:0,average:0,scale:4});
    expect(summarizeActivity([{date:"2026-12-25",count:0}],3).ticks).toEqual([4,3,2,1,0]);
    expect(dashboardPercent(0,0)).toBe(0);
    expect(dashboardPercent(2,8)).toBe(25);
    expect(dashboardPercent(12,8)).toBe(100);
    expect(dashboardPercent(-1,8)).toBe(0);
    expect(dashboardPercent(NaN,8)).toBe(0);
  });
});
