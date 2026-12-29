import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

test("PostgreSQL configuration loads the local environment before initialization", async () => {
  const directory = await mkdtemp(join(tmpdir(), "expenseiq-pg-env-test-"));
  try {
    await writeFile(
      join(directory, ".env"),
      "DATABASE_URL=postgresql://localuser:localpass@127.0.0.1:5432/expenseiq_test\n",
    );
    const moduleUrl = new URL("../src/config/database.js", import.meta.url).href;
    const script = `
      import { getDatabasePool, closeDatabasePool } from ${JSON.stringify(moduleUrl)};
      const pool = getDatabasePool();
      if (!pool) process.exitCode = 1;
      await closeDatabasePool();
    `;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: directory,
      env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.error?.message || result.stderr);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("invalid DATABASE_URL throws a sanitized error without leaking credentials", async () => {
  const moduleUrl = new URL("../src/config/database.js", import.meta.url).href;
  const sentinel = "super-secret-password-sentinel";
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", `import ${JSON.stringify(moduleUrl)};`],
    {
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        NODE_ENV: "production",
        DATABASE_SSL_MODE: "require",
        DATABASE_URL: `postgresql://user:${sentinel}@example.com:notaport/db`,
      },
      encoding: "utf8",
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DATABASE_URL is not a valid connection URL/);
  assert.equal(result.stderr.includes(sentinel), false);
});
