import pg from "pg";

const { Pool } = pg;

// Render's private PostgreSQL endpoint uses a self-signed certificate. The
// `require` mode keeps TLS encryption but skips certificate identity checks;
// it is only enabled explicitly for that private connection. Every other
// production connection keeps strict certificate verification.
const databaseSsl = process.env.NODE_ENV !== "production"
  ? false
  : process.env.DATABASE_SSL_MODE === "require"
    ? { rejectUnauthorized: false }
    : { rejectUnauthorized: true };

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: databaseSsl,
    })
  : null;

export function getDatabasePool() {
  return pool;
}

export async function checkDatabaseConnection() {
  if (!pool) {
    return { configured: false, connected: false };
  }

  await pool.query("SELECT 1");
  return { configured: true, connected: true };
}

export async function closeDatabasePool() {
  if (pool) {
    await pool.end();
  }
}
