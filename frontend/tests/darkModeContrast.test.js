import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("dark theme defines readable contrast overrides for contribution history and transaction amounts", async () => {
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  for (const selector of [
    ':root[data-theme="dark"] .savings-contribution-history > strong',
    ':root[data-theme="dark"] .savings-contribution-row',
    ':root[data-theme="dark"] .savings-contribution-row small',
    ':root[data-theme="dark"] .savings-contribution-row > strong',
    ':root[data-theme="dark"] .expense',
    ':root[data-theme="dark"] .income',
  ]) {
    assert.ok(css.includes(selector), `Missing dark-theme contrast selector: ${selector}`);
  }
});
