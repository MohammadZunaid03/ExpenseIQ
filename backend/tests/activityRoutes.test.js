import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createTransactionsRouter } from "../src/routes/transactions.js";
import { createCategoriesRouter } from "../src/routes/categories.js";
import { createBudgetsRouter } from "../src/routes/budgets.js";
import { createSavingsGoalsRouter } from "../src/routes/savingsGoals.js";
import { createActivityRouter } from "../src/routes/activityHistory.js";
import { activityHistory } from "../src/services/activityHistory.js";
import { createAccessToken } from "../src/utils/tokens.js";

const userId = "11111111-1111-4111-8111-111111111111";
const id = "33333333-3333-4333-8333-333333333333";

test("successful financial changes record their entity and action", async (t) => {
  process.env.JWT_SECRET = "isolated-test-secret-at-least-32-characters";
  const events = [];
  t.mock.method(activityHistory, "record", (event) => events.push(event));
  const pool = { async query(sql) {
    if (sql.includes("WITH owned_goal")) return { rowCount: 1, rows: [{ goalExists: true, goalUpdated: true, id, amount: "1" }] };
    return { rowCount: 1, rows: [{ id, type: "expense", transaction_date: "2026-01-01" }] };
  } };
  const app = express();
  app.use(express.json());
  const getPool = () => pool;
  app.use("/transactions", createTransactionsRouter({ getPool }));
  app.use("/categories", createCategoriesRouter({ getPool }));
  app.use("/budgets", createBudgetsRouter({ getPool }));
  app.use("/goals", createSavingsGoalsRouter({ getPool }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }));
  const base = "http://127.0.0.1:" + server.address().port;
  const headers = { Authorization: "Bearer " + createAccessToken(userId), "Content-Type": "application/json" };
  const cases = [
    ["transactions", "transaction", { type: "expense", amount: "10", title: "Test", transactionDate: "2026-01-01" }],
    ["categories", "category", { name: "Test", type: "expense", color: "#123456" }],
    ["budgets", "budget", { name: "Test", amountLimit: "100", periodStart: "2026-01-01", periodEnd: "2026-01-31" }],
    ["goals", "savings_goal", { name: "Test", targetAmount: "100", currentAmount: "0" }],
  ];
  for (const [path, entityType, body] of cases) {
    for (const [method, suffix, action] of [["POST", "", "created"], ["PUT", "/" + id, "updated"], ["DELETE", "/" + id, "deleted"]]) {
      const response = await fetch(base + "/" + path + suffix, { method, headers, ...(method === "DELETE" ? {} : { body: JSON.stringify(body) }) });
      assert.ok(response.ok, path + " " + method + " returned " + response.status);
      const event = events.at(-1);
      assert.equal(event.userId, userId);
      assert.equal(event.entityId, id);
      assert.equal(event.entityType, entityType);
      assert.equal(event.action, action);
    }
  }
  const response = await fetch(base + "/goals/" + id + "/contributions", { method: "POST", headers, body: JSON.stringify({ amount: "1" }) });
  assert.equal(response.status, 201);
  assert.equal(events.at(-1).entityType, "savings_goal");
  assert.equal(events.at(-1).action, "updated");
  assert.equal(events.length, 13);
});

test("history endpoint passes the current user and validated page to the store", async (t) => {
  process.env.JWT_SECRET = "isolated-test-secret-at-least-32-characters";
  const calls = [];
  const history = { async list(owner, page) { calls.push([owner, page]); return { events: [], total: 0, ...page }; } };
  const app = express();
  app.use("/activity", createActivityRouter({ history }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }));
  const url = "http://127.0.0.1:" + server.address().port + "/activity";
  const headers = { Authorization: "Bearer " + createAccessToken(userId) };
  assert.equal((await fetch(url + "?page=0", { headers })).status, 400);
  const response = await fetch(url + "?page=2&limit=10", { headers });
  assert.equal(response.status, 200);
  assert.deepEqual(calls, [[userId, { page: 2, limit: 10 }]]);
});
