import test from "node:test";
import assert from "node:assert/strict";
import { validateCategoryForm } from "./categoryValidation.js";

test("category form accepts valid names, types, and hex colors", () => {
  assert.deepEqual(validateCategoryForm({ name: "  Food ", type: "expense", color: "#22aa88" }), {
    isValid: true, errors: {}, value: { name: "Food", type: "expense", color: "#22aa88" },
  });
});

test("category form rejects missing or overlong names, invalid types, and malformed colors", () => {
  for (const form of [
    { name: " ", type: "expense", color: "#123456" },
    { name: "x".repeat(81), type: "expense", color: "#123456" },
    { name: "Food", type: "transfer", color: "#123456" },
    { name: "Food", type: "expense", color: "green" },
  ]) assert.equal(validateCategoryForm(form).isValid, false);
});

