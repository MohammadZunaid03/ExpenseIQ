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
const databaseConnectionString = process.env.DATABASE_URL && process.env.DATABASE_SSL_MODE === "require"
  ? (() => {
      const url = new URL(process.env.DATABASE_URL);
      url.searchParams.delete("sslmode");
      return url.toString();
    })()
  : process.env.DATABASE_URL;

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

