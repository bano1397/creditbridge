// Uploads dist/ to the four free Cloudflare Pages projects (classic Pages, no Workers, no billing).
// Run `npm run deploy` (builds with production origins first). Needs `wrangler login` once.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = path.join(ROOT, "node_modules/.bin/wrangler");
const sites = [["creditbridge-planner", "dist/planner"], ["aldermoor-transfer-desk", "dist/desks/aldermoor"], ["brightwater-transfer-desk", "dist/desks/brightwater"], ["larchfield-transfer-desk", "dist/desks/larchfield"]];
let failed = 0;
for (const [project, dir] of sites) {
  const r = spawnSync(W, ["pages", "deploy", path.join(ROOT, dir), "--project-name", project, "--branch", "main", "--commit-dirty=true"], { encoding: "utf8", cwd: ROOT });
  const out = `${r.stdout}${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, "");
  console.log(`== ${project}: exit ${r.status}`);
  console.log(out.split("\n").filter((l) => /Success|pages\.dev|ERROR|Uploaded/.test(l)).join("\n"));
  if (r.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
