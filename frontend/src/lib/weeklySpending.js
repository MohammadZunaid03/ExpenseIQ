export function summarizeWeeklySpending(weeks = []) {
  const normalized = Array.isArray(weeks) ? weeks : [];
  const amounts = normalized.map((week) => {
    const amount = Number(week.totalSpent);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  });
  return {
    total: amounts.reduce((sum, amount) => sum + amount, 0),
    maximum: Math.max(1, ...amounts),
  };
}

export function getWeeklyBarHeight(amount, maximum) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return 2;
  const scale = Number.isFinite(maximum) && maximum > 0 ? maximum : value;
  return Math.max(6, Math.min(100, (value / scale) * 100));
}

export function formatWeekLabel(weekStart) {
  if (typeof weekStart !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(weekStart)) return "—";
  const date = new Date(weekStart + "T00:00:00.000Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== weekStart) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
