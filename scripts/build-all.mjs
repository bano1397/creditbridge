// Runs the official build_network.mjs for every site in dist/ (add --check to only check).
import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILD = path.join(ROOT, "vendor/agentify-website/scripts/build_network.mjs");
const check = process.argv.includes("--check");
const sites = [path.join(ROOT, "dist/planner"), ...(await readdir(path.join(ROOT, "dist/desks"))).map((d) => path.join(ROOT, "dist/desks", d))];
let failed = 0;
for (const dir of sites) {
  const hocon = (await readdir(dir)).find((f) => f.endsWith(".hocon"));
  const args = [BUILD, path.join(dir, hocon), "--manifest", path.join(dir, "agent-manifest.json")];
  if (check) args.push("--check");
  const r = spawnSync(process.execPath, args, { encoding: "utf8" });
  const out = `${r.stdout}${r.stderr}`;
  const issues = out.split("\n").filter((l) => /^(ERROR|WARNING)/.test(l));
  console.log(`\n== ${path.relative(ROOT, dir)}: exit ${r.status}`);
  console.log(issues.length ? issues.join("\n") : out.trim().split("\n").slice(-3).join("\n"));
  if (r.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
