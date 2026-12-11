import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createSavingsGoalsRouter } from "../src/routes/savingsGoals.js";
import { createAccessToken } from "../src/utils/tokens.js";

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const GOAL_ID = "33333333-3333-4333-8333-333333333333";
const DETAILS = { name: "Emergency fund", targetAmount: "50000", currentAmount: "12500", targetDate: "2027-06-30" };

function createPool(ownerId = USER_A) {
  const queries = [];
  return {
    queries,
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (sql.startsWith("SELECT id, name")) return { rows: [{ id: GOAL_ID, name: "Emergency fund", targetAmount: "50000.00", currentAmount: "12500.00", targetDate: "2027-06-30" }], rowCount: 1 };
      if (sql.startsWith("INSERT INTO savings_goals")) return { rows: [{ id: GOAL_ID }], rowCount: 1 };
      if (sql.startsWith("UPDATE savings_goals")) {
        const owned = params[4] === GOAL_ID && params[5] === ownerId;
        return { rows: owned ? [{ id: GOAL_ID }] : [], rowCount: owned ? 1 : 0 };
      }
      if (sql.startsWith("DELETE FROM savings_goals")) {
        const owned = params[0] === GOAL_ID && params[1] === ownerId;
        return { rows: owned ? [{ id: GOAL_ID }] : [], rowCount: owned ? 1 : 0 };
      }
      throw new Error("Unexpected SQL in savings goal test: " + sql);
    },
  };
}

async function startApi(t, pool) {
  process.env.JWT_SECRET = "expenseiq-savings-goal-tests-secret-32-bytes";
  const app = express();
  app.use(express.json());
  app.use("/api/savings-goals", createSavingsGoalsRouter({ getPool: () => pool }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    if (typeof server.closeAllConnections === "function") server.closeAllConnections();
    server.close((error) => error ? reject(error) : resolve());
  }));
  return { url: "http://127.0.0.1:" + server.address().port + "/api/savings-goals", token: createAccessToken(USER_A) };
}

test("savings goal routes require authentication", async (t) => {
  const api = await startApi(t, createPool());
  assert.equal((await fetch(api.url)).status, 401);
});

test("GET returns only the signed-in user's goals with progress calculations", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const response = await fetch(api.url, { headers: { Authorization: "Bearer " + api.token } });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.goals[0].remainingAmount, "37500.00");
  assert.equal(payload.goals[0].percentComplete, 25);
  assert.deepEqual(pool.queries[0].params, [USER_A]);
  assert.match(pool.queries[0].sql, /WHERE user_id = \$1/);
});

test("POST validates and creates a savings goal for the authenticated user", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + api.token };
  const invalid = await fetch(api.url, { method: "POST", headers, body: JSON.stringify({ ...DETAILS, currentAmount: "60000" }) });
  assert.equal(invalid.status, 400);
  const valid = await fetch(api.url, { method: "POST", headers, body: JSON.stringify(DETAILS) });
  assert.equal(valid.status, 201);
  assert.deepEqual(pool.queries.at(-1).params, [USER_A, "Emergency fund", "50000.00", "12500.00", "2027-06-30"]);
});

test("PUT and DELETE cannot modify another user's savings goal", async (t) => {
  const pool = createPool(USER_B), api = await startApi(t, pool);
  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + api.token };
  const update = await fetch(api.url + "/" + GOAL_ID, { method: "PUT", headers, body: JSON.stringify(DETAILS) });
  const deletion = await fetch(api.url + "/" + GOAL_ID, { method: "DELETE", headers: { Authorization: "Bearer " + api.token } });
  assert.equal(update.status, 404);
  assert.equal(deletion.status, 404);
});

test("PUT and DELETE work for a goal owned by the signed-in user", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + api.token };
  assert.equal((await fetch(api.url + "/" + GOAL_ID, { method: "PUT", headers, body: JSON.stringify(DETAILS) })).status, 200);
  assert.equal((await fetch(api.url + "/" + GOAL_ID, { method: "DELETE", headers: { Authorization: "Bearer " + api.token } })).status, 200);
});
