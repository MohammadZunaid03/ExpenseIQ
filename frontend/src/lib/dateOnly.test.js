import test from "node:test";
import assert from "node:assert/strict";
import { toLocalDateInputValue } from "./dateOnly.js";

test("formats the calendar date from local date components", () => {
  const date = new Date(2026, 11, 13, 0, 15, 0);
  assert.equal(toLocalDateInputValue(date), "2026-12-13");
});

test("pads month and day values for date inputs", () => {
  const date = new Date(2026, 0, 5, 12, 0, 0);
  assert.equal(toLocalDateInputValue(date), "2026-01-05");
});

test("rejects invalid date values", () => {
  assert.throws(() => toLocalDateInputValue(new Date("invalid")), TypeError);
  assert.throws(() => toLocalDateInputValue("2026-12-13"), TypeError);
});
