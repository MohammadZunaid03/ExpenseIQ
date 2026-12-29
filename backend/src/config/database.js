import "dotenv/config";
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

// pg lets sslmode in the URL replace the explicit `ssl` object. Render's
// private URL can include that option, so remove only sslmode in the explicit
// Render mode and let the TLS object below control verification behavior.
function normalizeConnectionString(rawUrl) {
  if (!rawUrl || process.env.DATABASE_SSL_MODE !== "require") return rawUrl;
  try {
    const url = new URL(rawUrl);
    url.searchParams.delete("sslmode");
    return url.toString();
  } catch {
    throw new Error("DATABASE_URL is not a valid connection URL.");
  }
}

const databaseConnectionString = normalizeConnectionString(process.env.DATABASE_URL);

const pool = databaseConnectionString
  ? new Pool({
      connectionString: databaseConnectionString,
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

