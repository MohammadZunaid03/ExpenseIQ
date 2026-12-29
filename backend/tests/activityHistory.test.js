import test from "node:test";
import assert from "node:assert/strict";
import { createMongoConnection } from "../src/config/mongodb.js";
import { createActivityHistory, makeActivity, parseHistoryPage } from "../src/services/activityHistory.js";

const userId = "11111111-1111-4111-8111-111111111111";
const entityId = "33333333-3333-4333-8333-333333333333";

test("unconfigured MongoDB is optional", async () => {
  const mongo = createMongoConnection({ uri: "" });
  assert.equal(await mongo.database(), null);
  assert.deepEqual(await mongo.health(), { configured: false, connected: false });
  await mongo.close();
});

test("connection is shared, closed and retried after failure", async () => {
  let attempts = 0, closes = 0;
  const db = { command: async () => ({ ok: 1 }) };
  class Client {
    async connect() { if (++attempts === 1) throw Error("offline"); }
    db() { return db; }
    async close() { closes++; }
  }
  const mongo = createMongoConnection({ uri: "mock", Client });
  assert.deepEqual(await mongo.health(), { configured: true, connected: false });
  const [a, b] = await Promise.all([mongo.database(), mongo.database()]);
  assert.equal(a, db);
  assert.equal(b, db);
  assert.equal(attempts, 2);
  assert.deepEqual(await mongo.health(), { configured: true, connected: true });
  await mongo.close();
  assert.equal(closes, 2);
});

test("events retain only supported fields", () => {
  for (const entityType of ["transaction", "category", "budget", "savings_goal"]) {
    for (const action of ["created", "updated", "deleted"]) {
      const event = makeActivity({ userId, entityId, entityType, action,
        metadata: { type: "expense", description: "private", amount: 123 } });
      assert.equal(event.eventType, entityType + "." + action);
      assert.deepEqual(event.metadata, ["transaction", "category"].includes(entityType) ? { type: "expense" } : {});
    }
  }
  assert.equal(makeActivity({ userId, entityId, entityType: "other", action: "created" }), null);
});

test("pagination accepts bounded positive integers", () => {
  assert.deepEqual(parseHistoryPage({}), { page: 1, limit: 20 });
  assert.deepEqual(parseHistoryPage({ page: "2", limit: "50" }), { page: 2, limit: 50 });
  for (const query of [{ page: "0" }, { limit: "101" }, { page: ["1"] }, { page: "-1" }]) {
    assert.equal(parseHistoryPage(query), null);
  }
});

test("failed writes do not reject the financial caller", async () => {
  const errors = [];
  const history = createActivityHistory({ mongo: { database: async () => { throw Error("offline"); } }, report: (code) => errors.push(code) });
  assert.equal(history.record({ userId, entityId, entityType: "transaction", action: "created" }), undefined);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(errors, ["activity_write_failed"]);
});

test("history queries use the current user and stable ordering", async () => {
  const calls = [];
  const cursor = {
    sort(value) { calls.push(["sort", value]); return this; },
    skip(value) { calls.push(["skip", value]); return this; },
    limit(value) { calls.push(["limit", value]); return this; },
    async toArray() { return []; },
  };
  const collection = {
    async createIndexes() {},
    find(filter) { calls.push(["find", filter]); return cursor; },
    async countDocuments(filter) { calls.push(["count", filter]); return 0; },
  };
  const history = createActivityHistory({ mongo: { database: async () => ({ collection: () => collection }) } });
  assert.deepEqual(await history.list(userId, { page: 2, limit: 20 }), { events: [], page: 2, limit: 20, total: 0 });
  assert.deepEqual(calls, [["find", { userId }], ["sort", { timestamp: -1, _id: -1 }], ["skip", 20], ["limit", 20], ["count", { userId }]]);
});

test("health check fails when ping passes but database read is unauthorized", async () => {
  const logged = [];
  const db = {
    command: async () => ({ ok: 1 }),
    collection: () => ({
      findOne: async () => {
        const err = new Error("not authorized on test");
        err.name = "MongoServerError";
        err.code = 13;
        err.codeName = "Unauthorized";
        throw err;
      },
    }),
  };
  class Client {
    async connect() {}
    db() { return db; }
    async close() {}
  }
  const mongo = createMongoConnection({
    uri: "mongodb://mock-host/",
    Client,
    logError: (stage, error) => logged.push({ stage, code: error?.code, codeName: error?.codeName }),
  });
  assert.deepEqual(await mongo.health(), { configured: true, connected: false });
  assert.deepEqual(logged, [{ stage: "health", code: 13, codeName: "Unauthorized" }]);
  await mongo.close();
});

test("whitespace-only MONGODB_URI is treated as unconfigured and dbName is passed explicitly", async () => {
  const empty = createMongoConnection({ uri: "   " });
  assert.deepEqual(await empty.health(), { configured: false, connected: false });
  await empty.close();

  const seenDbNames = [];
  class Client {
    async connect() {}
    db(name) { seenDbNames.push(name); return { command: async () => ({ ok: 1 }) }; }
    async close() {}
  }
  const named = createMongoConnection({ uri: "mongodb://mock-host/", dbName: "expenseiq_staging", Client });
  assert.deepEqual(await named.health(), { configured: true, connected: true });
  assert.deepEqual(seenDbNames, ["expenseiq_staging"]);
  await named.close();
});
