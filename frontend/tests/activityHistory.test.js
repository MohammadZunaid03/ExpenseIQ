import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("activity view renders its accessible heading and refresh control", async () => {
  const server = await createServer({ configFile: false, esbuild: { jsx: "automatic" }, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: "custom" });
  try {
    const { default: ActivityHistory } = await server.ssrLoadModule("/src/ActivityHistory.jsx");
    const { LanguageProvider } = await server.ssrLoadModule("/src/LanguageContext.jsx");
    const markup = renderToStaticMarkup(React.createElement(LanguageProvider, null,
      React.createElement(ActivityHistory, { active: true })));
    assert.match(markup, /aria-labelledby="activity-heading"/);
    assert.match(markup, /Activity History/);
    assert.match(markup, /Refresh/);
  } finally { await server.close(); }
});

test("activity styles include dark theme and narrow-screen layout", async () => {
  const css = await readFile(new URL("../src/activity.css", import.meta.url), "utf8");
  assert.match(css, /data-theme="dark"/);
  assert.match(css, /@media \(max-width: 480px\)/);
});
