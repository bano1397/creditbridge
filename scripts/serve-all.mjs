// Serves the four dist/ sites on four local origins with scripts/static-server.mjs,
// which applies each site's _headers file exactly as production hosting does.
// planner 127.0.0.1:8080 · aldermoor localhost:8081 · brightwater [::1]:8082 · larchfield localhost:8083
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVE = path.join(ROOT, "scripts/static-server.mjs");
const LOGS = path.join(ROOT, "tests/e2e/.artifacts/logs");
mkdirSync(LOGS, { recursive: true });
const sites = [
  ["planner", ["--host", "127.0.0.1", "--port", "8080"]],
  ["desks/aldermoor", ["--host", "localhost", "--port", "8081"]],
  ["desks/brightwater", ["--host", "::1", "--port", "8082"]],
  ["desks/larchfield", ["--host", "localhost", "--port", "8083"]],
];
for (const [dir, args] of sites) {
  const log = path.join(LOGS, `${dir.replace("/", "-")}.jsonl`);
  const p = spawn(process.execPath, [SERVE, path.join(ROOT, "dist", dir), ...args, "--log", log], { stdio: "inherit" });
  process.on("SIGINT", () => p.kill()); process.on("SIGTERM", () => p.kill());
}
