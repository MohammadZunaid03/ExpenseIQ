import "dotenv/config";
import { MongoClient } from "mongodb";

function logMongoFailure(stage, error) {
  console.warn("mongodb_operation_failed", {
    stage,
    name: error?.name || "Error",
    code: error?.code ?? null,
    codeName: error?.codeName || null,
  });
}

export function createMongoConnection({
  uri = process.env.MONGODB_URI,
  dbName = process.env.MONGODB_DB_NAME,
  Client = MongoClient,
  logError = logMongoFailure,
} = {}) {
  const normalizedUri = typeof uri === "string" ? uri.trim() : "";
  const normalizedDbName = typeof dbName === "string" ? dbName.trim() : "";
  let client;
  let pending;
  let closing = false;
  async function database() {
    if (!normalizedUri || closing) return null;
    if (!pending) {
      const candidate = new Client(normalizedUri, { serverSelectionTimeoutMS: 2000, maxPoolSize: 10 });
      client = candidate;
      pending = candidate.connect().then(() => candidate.db(normalizedDbName || undefined)).catch(async (error) => {
        logError("connect", error);
        await candidate.close().catch(() => {});
        if (client === candidate) { client = undefined; pending = undefined; }
        throw new Error("Activity storage unavailable");
      });
    }
    return pending;
  }
  async function health() {
    if (!normalizedUri) return { configured: false, connected: false };
    try {
      const db = await database();
      if (!db) return { configured: true, connected: false };
      await db.command({ ping: 1 });
      if (typeof db.collection === "function") {
        await db.collection("activity_history").findOne({}, { projection: { _id: 1 } });
      }
      return { configured: true, connected: true };
    } catch (error) {
      logError("health", error);
      return { configured: true, connected: false };
    }
  }
  async function close() {
    closing = true;
    if (pending) await pending.catch(() => {});
    if (client) await client.close().catch(() => {});
    client = undefined;
    pending = undefined;
  }
  return { database, health, close };
}

export const activityMongo = createMongoConnection();
