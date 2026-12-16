import test from "node:test";
import assert from "node:assert/strict";
import { translate } from "./translations.js";

test("Hindi translations are returned for known interface labels", () => {
  assert.equal(translate("hi", "Overview"), "अवलोकन");
  assert.equal(translate("hi", "Transactions"), "लेन-देन");
  assert.equal(translate("hi", "Save transaction"), "लेन-देन सहेजें");
});

test("English remains the source language", () => {
  assert.equal(translate("en", "Overview"), "Overview");
});

test("unknown server-provided text safely falls back without being erased", () => {
  const message = "A new server validation message";
  assert.equal(translate("hi", message), message);
});
