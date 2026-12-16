import test from "node:test";
import assert from "node:assert/strict";
import {
  formatWeekLabel,
  getWeeklyBarHeight,
  summarizeWeeklySpending,
} from "../src/lib/weeklySpending.js";

test("summarizes valid weekly totals and ignores invalid values", () => {
  assert.deepEqual(summarizeWeeklySpending([
    { totalSpent: "125.50" },
    { totalSpent: "0.00" },
    { totalSpent: "not-a-number" },
    { totalSpent: "-10" },
  ]), { total: 125.5, maximum: 125.5 });
});

test("returns a safe empty summary when no weeks are supplied", () => {
  assert.deepEqual(summarizeWeeklySpending(null), { total: 0, maximum: 1 });
});

test("scales chart bars within the visible range", () => {
  assert.equal(getWeeklyBarHeight(0, 100), 2);
  assert.equal(getWeeklyBarHeight(1, 100), 6);
  assert.equal(getWeeklyBarHeight(50, 100), 50);
  assert.equal(getWeeklyBarHeight(150, 100), 100);
});

test("formats valid week labels and safely handles malformed or impossible dates", () => {
  assert.equal(formatWeekLabel("not-a-date"), "—");
  assert.equal(formatWeekLabel(null), "—");
  assert.equal(formatWeekLabel("2026-02-30"), "—");
  assert.equal(formatWeekLabel("2026-13-01"), "—");
  assert.notEqual(formatWeekLabel("2026-12-07"), "—");
});
