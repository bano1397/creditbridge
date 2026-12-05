// Spec section 6 negative checks: an invalid network, a cycle, an over-budget request and a denied origin
// must all fail closed. Build-time checks use the official build_network.mjs on a copy of dist/planner;
// runtime checks call the vendored runtime's own guard functions with CreditBridge's real manifest.
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BUILD = path.join(ROOT, "vendor/agentify-website/scripts/build_network.mjs");
const RT = (f) => new URL(`../../vendor/agentify-website/runtime/${f}`, import.meta.url).href;
const manifest = JSON.parse(readFileSync(path.join(ROOT, "dist/planner/agent-manifest.json"), "utf8"));

function buildWith(mutate) {
  const dir = mkdtempSync(path.join(tmpdir(), "cb-proto-"));
  try {
    cpSync(path.join(ROOT, "dist/planner"), dir, { recursive: true });
    const hocon = path.join(dir, "creditbridge_planner.hocon");
    const man = path.join(dir, "agent-manifest.json");
    mutate({ hocon, man, read: (f) => readFileSync(f, "utf8"), write: writeFileSync });
    const r = spawnSync(process.execPath, [BUILD, hocon, "--manifest", man], { encoding: "utf8" });
    return { status: r.status, out: `${r.stdout}${r.stderr}` };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test("the unmodified planner network builds", () => {
  assert.equal(buildWith(() => {}).status, 0);
});

test("invalid network: unparseable HOCON is refused", () => {
  const r = buildWith(({ hocon, write }) => write(hocon, "{ bad"));
  assert.notEqual(r.status, 0);
  assert.match(r.out, /parse error/i);
});

test("invalid network: a missing tool reference is refused", () => {
  const r = buildWith(({ hocon, read, write }) => write(hocon, read(hocon).replace('"tools": ["transcript_analyst"', '"tools": ["no_such_agent"')));
  assert.notEqual(r.status, 0);
  assert.match(r.out, /missing tool 'no_such_agent'/);
});

test("denied origin: a partner outside allowed_peers is refused at build time", () => {
  const r = buildWith(({ man, read, write }) => {
    const m = JSON.parse(read(man));
    m.allowed_peers = m.allowed_peers.filter((o) => !o.includes("8083"));
    write(man, JSON.stringify(m));
  });
  assert.notEqual(r.status, 0);
  assert.match(r.out, /is not allowed/);
});

test("denied origin: the runtime refuses any origin not in the closed peer list", async () => {
  const { manifestAllowsPeer } = await import(RT("engine.js"));
  for (const o of manifest.allowed_peers) assert.equal(manifestAllowsPeer(`${o}/x`, manifest), true, o);
  for (const bad of ["https://evil.example/x", "http://localhost:9999/x", "javascript:alert(1)"]) {
    assert.equal(manifestAllowsPeer(bad, manifest), false, bad);
  }
  assert.equal(manifest.peer_policy.mode, "closed");
});

test("cycle: the runtime refuses a call already in the chain", async () => {
  const { RemoteRegistry } = await import(RT("remote.js"));
  const reg = new RemoteRegistry();
  const key = reg.cacheKey("http://localhost:8081", "aldermoor_registrar");
  assert.throws(() => reg.checkCycle([key], "http://localhost:8081", "aldermoor_registrar"), (e) => e.code === "COMPOSITION_CYCLE");
});

test("over budget: partner calls, repeat calls, agent calls and the deadline are enforced", async () => {
  const { consumeRemoteBudget, consumeAgentBudget } = await import(RT("runner.js"));
  const comp = { remoteCalls: 0, peerCalls: new Map(), maxRemoteCalls: 4, maxCallsPerPeer: 1, agentCalls: 0, maxAgentCalls: 24, deadline: Date.now() + 90_000 };
  for (const k of ["a", "b", "c", "d"]) assert.equal(consumeRemoteBudget(comp, k), null);
  assert.match(consumeRemoteBudget(comp, "e"), /limit of 4/);
  const c2 = { ...comp, remoteCalls: 0, peerCalls: new Map() };
  consumeRemoteBudget(c2, "a");
  assert.match(consumeRemoteBudget(c2, "a"), /already consulted/);
  for (let i = 0; i < 24; i++) assert.equal(consumeAgentBudget(comp), null);
  assert.match(consumeAgentBudget(comp), /limit of 24/);
  assert.match(consumeAgentBudget({ ...comp, deadline: Date.now() - 1 }), /deadline/);
});
