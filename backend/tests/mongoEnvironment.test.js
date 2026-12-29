import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

test("MongoDB configuration loads the local environment before initialization", async () => {
  const directory = await mkdtemp(join(tmpdir(), "expenseiq-env-test-"));
  try {
    await writeFile(join(directory, ".env"), "MONGODB_URI=mock-configured-value\n");
    const moduleUrl = new URL("../src/config/mongodb.js", import.meta.url).href;
    const script = `
      import { createMongoConnection } from ${JSON.stringify(moduleUrl)};
      class Client {
        async connect() {}
        db() { return { command: async () => ({ ok: 1 }) }; }
        async close() {}
      }
      const connection = createMongoConnection({ Client });
      const health = await connection.health();
      await connection.close();
      if (!health.configured || !health.connected) process.exitCode = 1;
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
