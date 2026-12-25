export type ActivityDay = { date: string; count: number };

export function dashboardPercent(count: number, total: number) {
  return total > 0 && Number.isFinite(total) && Number.isFinite(count)
    ? Math.max(0, Math.min(100, (count / total) * 100)) : 0;
}

export function summarizeActivity(days: ActivityDay[], range: 3 | 7 = 7) {
  const visible = days.slice(-range);
  const total = visible.reduce((sum, day) => sum + day.count, 0);
  const peak = visible.reduce((max, day) => Math.max(max, day.count), 0);
  // Keep integer axis labels for small order counts.
  const step = Math.max(1, Math.ceil(peak / 4));
  return { days: visible, total, peak, average: visible.length ? total / visible.length : 0, scale: step * 4, ticks: [4, 3, 2, 1, 0].map(n => n * step) };
}
