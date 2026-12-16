import test from "node:test";
import assert from "node:assert/strict";
import { validateSavingsGoalForm } from "./savingsGoalValidation.js";

const validForm = {
  name: "Emergency fund",
  targetAmount: "50000.00",
  currentAmount: "12500.50",
  targetDate: "2027-06-30",
};

test("accepts a valid savings goal form", () => {
  assert.equal(validateSavingsGoalForm(validForm), "");
});

test("trims goal names and allows an optional target date", () => {
  assert.equal(validateSavingsGoalForm({ ...validForm, name: "  Travel fund  ", targetDate: "" }), "");
});

test("rejects missing or overlong goal names", () => {
  assert.match(validateSavingsGoalForm({ ...validForm, name: " " }), /goal name/);
  assert.match(validateSavingsGoalForm({ ...validForm, name: "x".repeat(121) }), /120 characters/);
});

test("rejects malformed, non-positive, or over-precision amounts", () => {
  for (const targetAmount of ["0", "-1", "1.234", "1e3", "10000000000"]) {
    assert.notEqual(validateSavingsGoalForm({ ...validForm, targetAmount }), "");
  }
  for (const currentAmount of ["-1", "1.234", "1e3"]) {
    assert.notEqual(validateSavingsGoalForm({ ...validForm, currentAmount }), "");
  }
});

test("rejects current savings above the target", () => {
  assert.match(validateSavingsGoalForm({ ...validForm, currentAmount: "50000.01" }), /cannot exceed/);
});

test("rejects impossible target dates", () => {
  assert.match(validateSavingsGoalForm({ ...validForm, targetDate: "2027-02-29" }), /valid target date/);
});
