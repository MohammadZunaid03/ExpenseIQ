import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import authRouter from "../src/routes/auth.js";

test("registration is rate limited with a generic response after repeated attempts", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.closeAllConnections?.();
    server.close((error) => error ? reject(error) : resolve());
  }));

  const url = "http://127.0.0.1:" + server.address().port + "/api/auth/register";
  const results = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: "", email: "invalid", password: "x" }),
    });
    results.push({ status: response.status, payload: await response.json(), retryAfter: response.headers.get("retry-after") });
  }
  assert.deepEqual(results.slice(0, 5).map((result) => result.status), [400, 400, 400, 400, 400]);
  assert.equal(results[5].status, 429);
  assert.match(results[5].payload.message, /Too many authentication attempts/);
  assert.ok(Number(results[5].retryAfter) > 0);
});

test("login is rate limited after repeated credential checks", async (t) => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.closeAllConnections?.();
    server.close((error) => error ? reject(error) : resolve());
  }));

  const url = "http://127.0.0.1:" + server.address().port + "/api/auth/login";
  const statuses = [];
  for (let attempt = 0; attempt < 11; attempt++) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "rate-limit-check@example.com", password: "invalid-test-password" }),
    });
    statuses.push(response.status);
  }
  assert.equal(statuses.slice(0, 10).includes(429), false);
  assert.equal(statuses[10], 429);
});

