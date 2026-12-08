import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const data = mkdtempSync(
  join(process.platform === "darwin" ? "/tmp" : tmpdir(), "golf-e2e-"),
);
mkdirSync(join(data, "db"));
const env = {
  ...process.env,
  RUST_LOG: "info",
  DATABASE_URL: `file:${join(data, "db/test.db")}`,
  DATA_DIRECTORY: data,
  NEXT_TELEMETRY_DISABLED: "1",
};

try {
  execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], {
    env,
    stdio: "inherit",
  });
} catch (error) {
  rmSync(data, { recursive: true, force: true });
  throw error;
}
const server = spawn(
  "node_modules/.bin/next",
  ["dev", "--hostname", "127.0.0.1", "--port", "3211"],
  { env, stdio: "inherit" },
);
process.on("SIGTERM", () => server.kill("SIGTERM"));
process.on("SIGINT", () => server.kill("SIGINT"));
server.on("exit", (code) => {
  rmSync(data, { recursive: true, force: true });
  process.exitCode = code ?? 0;
});
