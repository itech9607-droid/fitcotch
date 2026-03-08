import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const tsxCliPath = require.resolve("tsx/cli");
const envPath = resolve(process.cwd(), ".env");

if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [key, ...rest] = trimmed.split("=");
    if (!key || rest.length === 0 || process.env[key] !== undefined) continue;
    process.env[key] = rest.join("=").trim();
  }
}

// Force development mode for dev server
process.env.NODE_ENV = "development";

const child = spawn(process.execPath, [tsxCliPath, "server/index.ts"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || "development",
  },
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
