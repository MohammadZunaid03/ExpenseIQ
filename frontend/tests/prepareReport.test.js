import test from "node:test";
import assert from "node:assert/strict";
import { prepareReport } from "../src/lib/prepareReport.js";

const loaders = () => ({
  loadTransactions: async () => ({ transactions: [{ id: "t1", categoryId: "c1" }] }),
  loadCategories: async () => ({ categories: [{ id: "c1", name: "Food" }] }),
  loadAnalytics: async () => ({ categories: [{ categoryName: "Food", amount: 10 }], months: [] }),
});

test("exports freshly loaded analytics and category names", async () => {
  const report = await prepareReport(loaders());
  assert.equal(report.transactions[0].categoryName, "Food");
  assert.deepEqual(report.categories, [{ categoryName: "Food", amount: 10 }]);
});

test("does not export when a category or analytics request fails", async () => {
  for (const key of ["loadCategories", "loadAnalytics"]) {
    await assert.rejects(prepareReport({ ...loaders(), [key]: async () => { throw Error("unavailable"); } }), /unavailable/);
  }
});

test("rejects incomplete report responses", async () => {
  await assert.rejects(prepareReport({ ...loaders(), loadAnalytics: async () => ({ months: [] }) }), /incomplete/);
  await assert.rejects(prepareReport({ ...loaders(), loadCategories: async () => ({}) }), /incomplete/);
});
