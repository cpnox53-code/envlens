// language: JavaScript, file: test/config.test.mjs, runtime: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { readConfig } from "../dist/index.js";

const schema = {
  PORT: { type: "number", default: 3000, min: 1, max: 65535 },
  DEBUG: { type: "boolean", default: false },
  API_URL: { type: "url", required: true },
  NODE_ENV: { type: "enum", values: ["dev", "test", "prod"], default: "dev" },
};

test("applies defaults and coerces types", () => {
  const res = readConfig(schema, { API_URL: "https://example.com", DEBUG: "yes" });
  assert.equal(res.ok, true);
  assert.deepEqual(res.values, { PORT: 3000, DEBUG: true, API_URL: "https://example.com", NODE_ENV: "dev" });
});

test("reports every issue in one pass", () => {
  const res = readConfig(schema, { PORT: "abc", DEBUG: "maybe", NODE_ENV: "staging" });
  assert.equal(res.ok, false);
  assert.equal(res.issues.length, 4);
});
