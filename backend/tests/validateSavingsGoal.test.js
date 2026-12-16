import test from "node:test";
import assert from "node:assert/strict";
import { isValidSavingsGoalId, validateSavingsGoal } from "../src/utils/validateSavingsGoal.js";

const VALID_GOAL = {
  name: "Emergency fund",
  targetAmount: "50000.00",
  currentAmount: "12500.50",
  targetDate: "2027-06-30",
};

test("savings goal validation normalizes valid monetary values", () => {
  const result = validateSavingsGoal(VALID_GOAL);
  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.value.targetAmount, "50000.00");
  assert.equal(result.value.currentAmount, "12500.50");
});

test("savings goal validation defaults current savings and target date", () => {
  const result = validateSavingsGoal({ name: "Laptop", targetAmount: "75000" });
  assert.equal(result.isValid, true);
  assert.equal(result.value.currentAmount, "0.00");
  assert.equal(result.value.targetDate, null);
});

test("savings goal validation rejects invalid amounts and savings above target", () => {
  for (const targetAmount of ["0", "-1", "1.999", "1e3", ""]) {
    assert.ok(validateSavingsGoal({ ...VALID_GOAL, targetAmount }).errors.targetAmount);
  }
  assert.ok(validateSavingsGoal({ ...VALID_GOAL, currentAmount: "-1" }).errors.currentAmount);
  assert.ok(validateSavingsGoal({ ...VALID_GOAL, currentAmount: "50000.01" }).errors.currentAmount);
});

test("savings goal validation rejects invalid names and impossible target dates", () => {
  assert.ok(validateSavingsGoal({ ...VALID_GOAL, name: " " }).errors.name);
  assert.ok(validateSavingsGoal({ ...VALID_GOAL, targetDate: "2027-02-30" }).errors.targetDate);
  assert.ok(validateSavingsGoal({ ...VALID_GOAL, targetDate: "30-06-2027" }).errors.targetDate);
});

test("savings goal IDs must be UUIDs", () => {
  assert.equal(isValidSavingsGoalId("55555555-5555-4555-8555-555555555555"), true);
  assert.equal(isValidSavingsGoalId("not-a-uuid"), false);
});
