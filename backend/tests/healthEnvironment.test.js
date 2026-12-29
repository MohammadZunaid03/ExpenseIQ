import test from "node:test";
import assert from "node:assert/strict";
import app, { getDeploymentEnvironment } from "../src/app.js";

test("deployment environment prefers APP_ENV while keeping NODE_ENV fallback", () => {
  assert.equal(getDeploymentEnvironment({ APP_ENV: "staging", NODE_ENV: "production" }), "staging");
  assert.equal(getDeploymentEnvironment({ APP_ENV: "  staging  ", NODE_ENV: "production" }), "staging");
  assert.equal(getDeploymentEnvironment({ APP_ENV: "", NODE_ENV: "production" }), "production");
  assert.equal(getDeploymentEnvironment({ NODE_ENV: "production" }), "production");
  assert.equal(getDeploymentEnvironment({}), "development");
});

test("GET /api/health reports APP_ENV when configured", async (t) => {
  const previousAppEnv = process.env.APP_ENV;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  process.env.APP_ENV = "staging";

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    if (previousAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = previousAppEnv;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    await new Promise((resolve) => {
      server.closeAllConnections();
      server.close(resolve);
    });
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`);
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.success, true);
  assert.equal(payload.environment, "staging");
});
