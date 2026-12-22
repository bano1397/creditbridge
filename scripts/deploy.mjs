// Uploads dist/ to the four free Cloudflare Pages projects (classic Pages, no Workers, no billing).
// Run `npm run deploy` (builds with production origins first). Needs `wrangler login` once.
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = path.join(ROOT, "node_modules/.bin/wrangler");
// CreditBridge keeps its own Wrangler login, apart from any other login on this computer,
// and refuses to upload unless that login can see the expected Cloudflare account.
const ACCOUNT = "2b0d0bb7581f2aa84dc15762b59c4a91";
const env = { ...process.env, XDG_CONFIG_HOME: path.join(os.homedir(), ".config/creditbridge"), CLOUDFLARE_ACCOUNT_ID: ACCOUNT };
const who = spawnSync(W, ["whoami"], { encoding: "utf8", cwd: ROOT, env });
if (!who.stdout.includes(ACCOUNT)) {
  console.error("Stopped: this login is not the CreditBridge Cloudflare account. Nothing was uploaded. See docs/DEPLOYMENT.md.");
  process.exit(1);
}
const sites = [["creditbridge-planner", "dist/planner"], ["aldermoor-transfer-desk", "dist/desks/aldermoor"], ["brightwater-transfer-desk", "dist/desks/brightwater"], ["larchfield-transfer-desk", "dist/desks/larchfield"]];
let failed = 0;
for (const [project, dir] of sites) {
  const r = spawnSync(W, ["pages", "deploy", path.join(ROOT, dir), "--project-name", project, "--branch", "main", "--commit-dirty=true"], { encoding: "utf8", cwd: ROOT, env });
  const out = `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, "");
  console.log(`== ${project}: exit ${r.status}`);
  console.log(out.split("\n").filter((l) => /Success|pages\.dev|ERROR|Uploaded/.test(l)).join("\n"));
  if (r.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
