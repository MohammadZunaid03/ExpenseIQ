import test from "node:test";
import assert from "node:assert/strict";
import { fetchAllTransactions } from "../src/lib/fetchAllTransactions.js";

test("retrieves every page and preserves transaction order", async () => {
  const calls = [];
  const pages = [
    { transactions: [{ id: "1" }, { id: "2" }] },
    { transactions: [{ id: "3" }] },
  ];
  const result = await fetchAllTransactions(async (filters) => {
    calls.push(filters);
    return pages[calls.length - 1];
  }, { pageSize: 2 });

  assert.deepEqual(result.map((item) => item.id), ["1", "2", "3"]);
  assert.deepEqual(calls, [{ limit: 2, offset: 0 }, { limit: 2, offset: 2 }]);
});

test("stops after a short final page without making an unnecessary request", async () => {
  let calls = 0;
  const result = await fetchAllTransactions(async () => {
    calls += 1;
    return { transactions: [{ id: "only" }] };
  });
  assert.equal(result.length, 1);
  assert.equal(calls, 1);
});

test("supports an empty transaction history", async () => {
  const result = await fetchAllTransactions(async () => ({ transactions: [] }));
  assert.deepEqual(result, []);
});

test("rejects invalid loaders and page sizes", async () => {
  await assert.rejects(fetchAllTransactions(null), TypeError);
  await assert.rejects(fetchAllTransactions(async () => ({ transactions: [] }), { pageSize: 101 }), RangeError);
});

test("rejects malformed API pages instead of silently exporting partial data", async () => {
  await assert.rejects(fetchAllTransactions(async () => ({ transactions: null })), /invalid page/i);
});
