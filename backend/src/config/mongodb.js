import "dotenv/config";
import { MongoClient } from "mongodb";

export function createMongoConnection({ uri = process.env.MONGODB_URI, Client = MongoClient } = {}) {
  let client;
  let pending;
  let closing = false;
  async function database() {
    if (!uri || closing) return null;
    if (!pending) {
      const candidate = new Client(uri, { serverSelectionTimeoutMS: 2000, maxPoolSize: 10 });
      client = candidate;
      pending = candidate.connect().then(() => candidate.db()).catch(async () => {
        await candidate.close().catch(() => {});
        if (client === candidate) { client = undefined; pending = undefined; }
        throw new Error("Activity storage unavailable");
      });
    }
    return pending;
  }
  async function health() {
    if (!uri) return { configured: false, connected: false };
    try {
      const db = await database();
      if (!db) return { configured: true, connected: false };
      await db.command({ ping: 1 });
      return { configured: true, connected: true };
    } catch { return { configured: true, connected: false }; }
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
