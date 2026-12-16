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
      if (sql.includes("FROM savings_goal_contributions AS contributions")) {
        return { rows: ownerId === params[1] ? [{
          id: "44444444-4444-4444-8444-444444444444",
          amount: "1250.00",
          note: "Monthly deposit",
          contributedAt: "2026-12-14T08:00:00.000Z",
        }] : [], rowCount: ownerId === params[1] ? 1 : 0 };
      }
      if (sql.includes("WITH owned_goal AS MATERIALIZED")) {
        const owned = ownerId === params[1];
        const withinTarget = Number(params[2]) <= 37500;
        return { rows: [{
          goalExists: owned,
          id: owned && withinTarget ? "44444444-4444-4444-8444-444444444444" : null,
          amount: owned && withinTarget ? params[2] : null,
          note: params[3],
          contributedAt: owned && withinTarget ? "2026-12-14T08:00:00.000Z" : null,
          goalUpdated: owned && withinTarget,
        }], rowCount: 1 };
      }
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

test("GET contribution history is scoped to the goal owner", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const response = await fetch(api.url + "/" + GOAL_ID + "/contributions", {
    headers: { Authorization: "Bearer " + api.token },
  });
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.contributions[0].amount, "1250.00");
  assert.equal(payload.contributions[0].note, "Monthly deposit");
  assert.deepEqual(pool.queries[0].params, [GOAL_ID, USER_A]);
  assert.match(pool.queries[0].sql, /contributions\.user_id = \$2/);
});

test("POST contribution records a deposit and updates only the owned goal", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const response = await fetch(api.url + "/" + GOAL_ID + "/contributions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + api.token },
    body: JSON.stringify({ amount: "1000.50", note: "Monthly deposit" }),
  });
  const payload = await response.json();
  assert.equal(response.status, 201);
  assert.equal(payload.contribution.amount, "1000.50");
  assert.equal(payload.contribution.note, "Monthly deposit");
  const query = pool.queries[0];
  assert.deepEqual(query.params, [GOAL_ID, USER_A, "1000.50", "Monthly deposit"]);
  assert.match(query.sql, /FOR UPDATE/);
  assert.match(query.sql, /current_amount \+ \$3 <= target_amount/);
});

test("POST rejects contributions above the remaining target and inaccessible goals", async (t) => {
  const pool = createPool(), api = await startApi(t, pool);
  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + api.token };
  const tooLarge = await fetch(api.url + "/" + GOAL_ID + "/contributions", {
    method: "POST", headers, body: JSON.stringify({ amount: "40000" }),
  });
  assert.equal(tooLarge.status, 400);

  const otherOwnerApi = await startApi(t, createPool(USER_B));
  const missing = await fetch(otherOwnerApi.url + "/" + GOAL_ID + "/contributions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + otherOwnerApi.token },
    body: JSON.stringify({ amount: "100" }),
  });
  assert.equal(missing.status, 404);
});

test("contribution endpoints reject unauthenticated requests and invalid goal IDs", async (t) => {
  const api = await startApi(t, createPool());
  assert.equal((await fetch(api.url + "/" + GOAL_ID + "/contributions")).status, 401);
  const invalid = await fetch(api.url + "/not-a-uuid/contributions", {
    headers: { Authorization: "Bearer " + api.token },
  });
  assert.equal(invalid.status, 400);
});
