import test from "node:test";
import assert from "node:assert/strict";
import { applyTheme, getInitialTheme, THEME_STORAGE_KEY } from "./themePreference.js";

test("theme preference defaults to light and restores dark from storage", () => {
  assert.equal(getInitialTheme({ getItem: () => null }), "light");
  assert.equal(getInitialTheme({ getItem: () => "dark" }), "dark");
  assert.equal(getInitialTheme({ getItem: () => "unexpected" }), "light");
});

test("theme application updates the document root and persists the choice", () => {
  const root = { dataset: {}, style: {} };
  const values = new Map();
  const storage = { setItem: (key, value) => values.set(key, value) };

  applyTheme("dark", root, storage);
  assert.equal(root.dataset.theme, "dark");
  assert.equal(root.style.colorScheme, "dark");
  assert.equal(values.get(THEME_STORAGE_KEY), "dark");

  applyTheme("light", root, storage);
  assert.equal(root.dataset.theme, "light");
  assert.equal(root.style.colorScheme, "light");
});

test("theme preference remains usable when browser storage throws", () => {
  const blockedStorage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(getInitialTheme(blockedStorage), "light");
  const root = { dataset: {}, style: {} };
  applyTheme("dark", root, blockedStorage);
  assert.equal(root.dataset.theme, "dark");
});

