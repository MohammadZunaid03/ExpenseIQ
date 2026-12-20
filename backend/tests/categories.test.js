import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createCategoriesRouter } from "../src/routes/categories.js";
import { createAccessToken } from "../src/utils/tokens.js";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const CATEGORY_ID = "33333333-3333-4333-8333-333333333333";
const CATEGORY = { id: CATEGORY_ID, name: "Food", type: "expense", color: "#22aa88", isDefault: false };

function makePool(ownerId = USER_ID) {
  const queries = [];
  return { queries, async query(sql, params = []) {
    queries.push({ sql, params });
    if (sql.startsWith("SELECT id, name")) return { rows: [CATEGORY], rowCount: 1 };
    if (sql.startsWith("INSERT INTO categories")) return { rows: [CATEGORY], rowCount: 1 };
    if (sql.startsWith("UPDATE categories")) return { rows: params[3] === CATEGORY_ID && params[4] === ownerId ? [CATEGORY] : [], rowCount: params[3] === CATEGORY_ID && params[4] === ownerId ? 1 : 0 };
    if (sql.startsWith("DELETE FROM categories")) return { rows: params[0] === CATEGORY_ID && params[1] === ownerId ? [{ id: CATEGORY_ID }] : [], rowCount: params[0] === CATEGORY_ID && params[1] === ownerId ? 1 : 0 };
    throw new Error("Unexpected category query: " + sql);
  }};
}

async function startApi(t, pool) {
  process.env.JWT_SECRET = "expenseiq-category-route-tests-secret-32-bytes";
  const app = express();
  app.use(express.json());
  app.use("/api/categories", createCategoriesRouter({ getPool: () => pool }));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.closeAllConnections?.();
    server.close((error) => error ? reject(error) : resolve());
  }));
  return { url: "http://127.0.0.1:" + server.address().port + "/api/categories", token: createAccessToken(USER_ID) };
}

test("category list requires authentication and returns defaults plus user categories", async (t) => {
  const pool = makePool();
  const api = await startApi(t, pool);
  assert.equal((await fetch(api.url)).status, 401);
  const response = await fetch(api.url, { headers: { Authorization: "Bearer " + api.token } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).categories[0].name, "Food");
  assert.deepEqual(pool.queries[0].params, [USER_ID]);
  assert.match(pool.queries[0].sql, /user_id = \$1 OR user_id IS NULL/);
});

test("category creation validates and stores the authenticated owner and fields", async (t) => {
  const pool = makePool();
  const api = await startApi(t, pool);
  const headers = { Authorization: "Bearer " + api.token, "Content-Type": "application/json" };
  assert.equal((await fetch(api.url, { method: "POST", headers, body: JSON.stringify({ name: " ", type: "expense" }) })).status, 400);
  const response = await fetch(api.url, { method: "POST", headers, body: JSON.stringify({ name: " Food ", type: "expense", color: "#22aa88" }) });
  assert.equal(response.status, 201);
  assert.deepEqual(pool.queries[0].params, [USER_ID, "Food", "expense", "#22aa88"]);
});

test("category updates and deletes are limited to categories owned by the signed-in user", async (t) => {
  const pool = makePool(OTHER_USER_ID);
  const api = await startApi(t, pool);
  const headers = { Authorization: "Bearer " + api.token, "Content-Type": "application/json" };
  const body = JSON.stringify({ name: "Meals", type: "expense", color: "#123456" });
  assert.equal((await fetch(api.url + "/" + CATEGORY_ID, { method: "PUT", headers, body })).status, 404);
  assert.equal((await fetch(api.url + "/" + CATEGORY_ID, { method: "DELETE", headers })).status, 404);
  assert.equal(pool.queries.length, 2);
  assert.equal(pool.queries[0].params[4], USER_ID);
  assert.equal(pool.queries[1].params[1], USER_ID);
});

test("category update and delete succeed for the owner", async (t) => {
  const pool = makePool();
  const api = await startApi(t, pool);
  const headers = { Authorization: "Bearer " + api.token, "Content-Type": "application/json" };
  assert.equal((await fetch(api.url + "/" + CATEGORY_ID, { method: "PUT", headers, body: JSON.stringify({ name: "Meals", type: "expense", color: "#123456" }) })).status, 200);
  const response = await fetch(api.url + "/" + CATEGORY_ID, { method: "DELETE", headers });
  assert.equal(response.status, 200);
  assert.match((await response.json()).message, /Existing transactions are retained/);
});
