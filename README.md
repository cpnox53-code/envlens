# envlens

Small, dependency-free environment variable validation for Node.js.
Define one schema, get typed values — or every problem at once, with readable messages.

## Install
npm install envlens

## Usage
import { readConfig } from "envlens";

const config = readConfig({
  PORT: { type: "number", default: 3000, min: 1, max: 65535 },
  API_URL: { type: "url", required: true },
  NODE_ENV: { type: "enum", values: ["dev", "test", "prod"], default: "dev" },
});

if (!config.ok) {
  for (const issue of config.issues) console.error(issue.message);
  process.exit(1);
}
console.log(config.values.PORT + 1);

## Why
Configuration bugs usually surface far from the line that caused them.
envlens checks everything at startup, in one pass, with zero dependencies.

## Development
npm install && npm test

## License
MIT
