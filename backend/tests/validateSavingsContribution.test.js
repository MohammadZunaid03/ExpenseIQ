import test from "node:test";
import assert from "node:assert/strict";
import { validateSavingsContribution } from "../src/utils/validateSavingsContribution.js";

test("normalizes a valid contribution and optional note", () => {
  assert.deepEqual(validateSavingsContribution({ amount: "1250.5", note: "  Monthly deposit  " }), {
    isValid: true,
    errors: {},
    value: { amount: "1250.50", note: "Monthly deposit" },
  });
});

test("allows a contribution without a note", () => {
  assert.equal(validateSavingsContribution({ amount: 500 }).value.note, null);
});

test("rejects zero, negative, malformed and over-precision amounts", () => {
  for (const amount of ["0", "-1", "1.234", "1e3", "10000000000", ""]) {
    assert.equal(validateSavingsContribution({ amount }).isValid, false, String(amount));
  }
});

test("rejects notes longer than 240 characters and non-string notes", () => {
  assert.equal(validateSavingsContribution({ amount: "10", note: "x".repeat(241) }).isValid, false);
  assert.equal(validateSavingsContribution({ amount: "10", note: 42 }).isValid, false);
});
