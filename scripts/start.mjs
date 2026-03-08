import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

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

process.env.NODE_ENV = process.env.NODE_ENV || "production";
await import("../dist/index.cjs");
