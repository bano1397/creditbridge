// The runtime gives a desk's bridge page 10 seconds to answer. Its scripts load in a chain, so
// the desk preloads and briefly caches every one of them (see bridgeHeaders in scripts/sync.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const DIST = new URL("../../dist/desks/", import.meta.url).pathname;

/** Every script the bridge page loads: its own tag, the desk's bridge actions, and all their imports. */
async function chain(dir) {
  const seen = new Set();
  const walk = async (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const text = await readFile(path.join(dir, file), "utf8");
    for (const [, spec] of text.matchAll(/^\s*(?:import|export)\b[^;"']*?\bfrom\s*["'](\.[^"']+)["']/gm)) await walk(path.posix.join(path.posix.dirname(file), spec));
  };
  const html = await readFile(path.join(dir, "bridge/action-bridge.html"), "utf8");
  for (const [, src] of html.matchAll(/<script[^>]*src="([^"]+)"/g)) await walk(path.posix.join("/bridge", src));
  await walk("/bridge/bridge-actions.js");
  return [...seen].sort();
}

for (const slug of ["aldermoor", "brightwater", "larchfield"]) {
  test(`${slug}: the bridge page preloads and caches its whole script chain, but never the policy`, async () => {
    const dir = path.join(DIST, slug);
    const text = await readFile(path.join(dir, "_headers"), "utf8");
    const block = (p) => text.split(/\n\n+/).filter((b) => b.trim().split("\n")[0] === p).join("\n");
    const scripts = await chain(dir);
    assert.ok(scripts.length >= 10, `only found ${scripts.join(", ")}`);
    const preloaded = [...block("/bridge/action-bridge").matchAll(/<([^>]+)>; rel=modulepreload/g)].map((m) => m[1]).sort();
    assert.deepEqual(preloaded, scripts);
    for (const s of scripts) assert.match(block(s), /Cache-Control: public, max-age=600/, s);
    assert.doesNotMatch(block("/policy.json"), /Cache-Control/, "rules must always be current");
  });
}
