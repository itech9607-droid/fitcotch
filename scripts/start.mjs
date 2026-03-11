import { spawn } from "child_process";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// Load .env file and parse it into key=value pairs
function loadEnv() {
    try {
        const envPath = resolve(process.cwd(), ".env");
        if (!existsSync(envPath)) return {};
        const content = readFileSync(envPath, "utf-8");
        const env = {};
        for (const line of content.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith("#")) continue;
            const eqIndex = trimmed.indexOf("=");
            if (eqIndex === -1) continue;
            const key = trimmed.slice(0, eqIndex).trim();
            const value = trimmed.slice(eqIndex + 1).trim();
            env[key] = value;
        }
        return env;
    } catch {
        return {};
    }
}

const envVars = loadEnv();

// Start the built server
const server = spawn(
    process.execPath,
    ["dist/index.cjs"],
    {
        stdio: "inherit",
        env: {
            ...process.env,
            ...envVars,
            NODE_ENV: "production",
        },
    }
);

server.on("close", (code) => {
    process.exit(code ?? 0);
});

process.on("SIGINT", () => {
    server.kill("SIGINT");
});

process.on("SIGTERM", () => {
    server.kill("SIGTERM");
});
