import { activityMongo } from "../config/mongodb.js";

export const ENTITY_TYPES = ["transaction", "category", "budget", "savings_goal"];
const ACTIONS = ["created", "updated", "deleted"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseHistoryPage(query = {}) {
  const parse = (value, fallback, max) => {
    if (value === undefined) return fallback;
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;
    const n = Number(value);
    return Number.isSafeInteger(n) && n <= max ? n : null;
  };
  const page = parse(query.page, 1, 10000);
  const limit = parse(query.limit, 20, 100);
  return page && limit ? { page, limit } : null;
}

export function makeActivity({ userId, entityType, entityId, action, metadata = {}, requestId }) {
  if (!UUID.test(userId || "") || !UUID.test(entityId || "") ||
      !ENTITY_TYPES.includes(entityType) || !ACTIONS.includes(action)) return null;
  const safeMetadata = {};
  if (["transaction", "category"].includes(entityType) && ["income", "expense"].includes(metadata?.type)) {
    safeMetadata.type = metadata.type;
  }
  const event = { eventType: entityType + "." + action, userId, entityType, entityId,
    timestamp: new Date(), metadata: safeMetadata };
  if (typeof requestId === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(requestId)) event.requestId = requestId;
  return event;
}

export function createActivityHistory({ mongo = activityMongo, report = () => {}, maxPending = 100 } = {}) {
  let indexes;
  let pending = 0;
  async function collection() {
    const db = await mongo.database();
    if (!db) return null;
    const coll = db.collection("activity_history");
    if (!indexes) {
      indexes = coll.createIndexes([
        { key: { userId: 1, timestamp: -1, _id: -1 } },
        { key: { eventType: 1, timestamp: -1 } },
        { key: { entityType: 1, entityId: 1 } },
      ]).catch((error) => {
        indexes = undefined;
        console.warn("activity_index_failed", {
          name: error?.name || "Error",
          code: error?.code ?? null,
          codeName: error?.codeName || null,
        });
        throw new Error("Activity storage unavailable");
      });
    }
    await indexes;
    return coll;
  }
  function record(details) {
    const event = makeActivity(details);
    if (!event || pending >= maxPending) { if (event) report("activity_dropped"); return; }
    pending++;
    void (async () => {
      const coll = await collection();
      if (coll) await coll.insertOne(event);
    })().catch(() => report("activity_write_failed")).finally(() => { pending--; });
  }
  async function list(userId, { page, limit }) {
    if (!UUID.test(userId || "")) throw new Error("Invalid user");
    const coll = await collection();
    if (!coll) throw new Error("Activity storage unavailable");
    const filter = { userId };
    const [rows, total] = await Promise.all([
      coll.find(filter, { projection: { userId: 0 } })
        .sort({ timestamp: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      coll.countDocuments(filter),
    ]);
    return { events: rows, page, limit, total };
  }
  return { record, list, initialize: collection };
}

export const activityHistory = createActivityHistory({
  report: (code) => console.warn(code),
});
