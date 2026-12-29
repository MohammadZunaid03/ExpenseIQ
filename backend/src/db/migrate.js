import "dotenv/config";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { getDatabasePool, closeDatabasePool } from "../config/database.js";

const migrations = [
  {
    version: "001_initial_schema",
    path: new URL("../../db/migrations/001_initial_schema.sql", import.meta.url),
  },
  {
    version: "002_savings_goal_contributions",
    path: new URL("../../db/migrations/002_savings_goal_contributions.sql", import.meta.url),
  },
];

async function runMigrations() {
  const pool = getDatabasePool();

  if (!pool) {
    throw new Error("DATABASE_URL is missing. Configure it in backend/.env before running migrations.");
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(120) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  for (const migration of migrations) {
    const existing = await pool.query(
      "SELECT version FROM schema_migrations WHERE version = $1",
      [migration.version],
    );

    if (existing.rowCount > 0) {
      console.log(`Migration already applied: ${migration.version}`);
      continue;
    }

    const sql = await readFile(fileURLToPath(migration.path), "utf8");
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (version) VALUES ($1)",
        [migration.version],
      );
      await client.query("COMMIT");
      console.log(`Migration applied successfully: ${migration.version}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

function sanitizeMigrationErrorMessage(message) {
  if (typeof message !== "string" || !message) return "Migration failed.";
  return message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted-database-url]");
}

try {
  await runMigrations();
} catch (error) {
  console.error("Database migration failed:", {
    name: error?.name || "Error",
    code: error?.code || "UNKNOWN",
    message: sanitizeMigrationErrorMessage(error?.message),
  });
  process.exitCode = 1;
} finally {
  await closeDatabasePool();
}
