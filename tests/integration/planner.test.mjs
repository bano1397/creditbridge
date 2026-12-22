// Planner logic against the generated planner (dist/planner), run `npm run build` first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { Planner } = await import(new URL("../../dist/planner/js/planner.js", import.meta.url).href);
const { DESKS } = await import(new URL("../../dist/planner/js/desks.js", import.meta.url).href);
const transcript = JSON.parse(readFileSync(new URL("../../data/demo-transcript.json", import.meta.url)));

function loaded() { const p = new Planner(); assert.equal(p.setTranscript(transcript).ok, true); return p; }

test("prepare lists only selected desks with the canonical request", () => {
  const p = loaded();
  p.setSelected(["aldermoor", "larchfield"]);
  const r = p.prepare();
  assert.equal(r.institutions.length, 2);
  assert.match(r.request, /^Assess transfer from WMC: ENG101 A-, /);
});

test("at most three institutions can be selected; unknown slugs ignored", () => {
  const p = loaded();
  p.setSelected(["aldermoor", "nope", "brightwater", "larchfield", "aldermoor"]);
  assert.ok(p.selected.size <= 3);
  assert.ok(!p.selected.has("nope"));
});

test("parseTotals reads desk lines, including model-reformatted ones", () => {
  assert.deepEqual(Planner.parseTotals('{"summary_line":"CREDITBRIDGE-TOTALS institution=ALD courses=20 granted=30 not_recognised=9 uncertain=1 cap=30"'),
    { institution: "ALD", courses: 20, credits_granted: 30, not_recognised_courses: 9, uncertain_courses: 1 });
  assert.equal(Planner.parseTotals("no totals here"), null);
});

test("no recompute without consent; mismatch detected and request tampering flagged", async () => {
  const p = loaded();
  const ald = DESKS.find((d) => d.slug === "aldermoor");
  const host = new URL(ald.origin).host;
  assert.equal((await p.recompute("aldermoor")).ok, false, "must not fetch before consent");
  // Simulate an allowed desk with a local policy fetch.
  const policy = JSON.parse(readFileSync(new URL("../../data/aldermoor-policy.json", import.meta.url)));
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => policy });
  try {
    p.recordConsent(host, "allow");
    assert.equal((await p.recompute("aldermoor")).ok, true);
  } finally { globalThis.fetch = realFetch; }
  p.recordReported(host, "desk-tool", "CREDITBRIDGE-TOTALS institution=ALD courses=20 granted=30 not_recognised=9 uncertain=1");
  assert.equal(p.verification("aldermoor").state, "verified");
  p.recordReported(host, "desk-tool", "CREDITBRIDGE-TOTALS institution=ALD courses=20 granted=33 not_recognised=9 uncertain=1");
  assert.equal(p.verification("aldermoor").state, "mismatch");
  p.recordReported(host, "desk-tool", "CREDITBRIDGE-TOTALS institution=ALD courses=20 granted=30 not_recognised=9 uncertain=1");
  p.recordSent(host, "Assess transfer from WMC: CS110 A");
  assert.match(p.verification("aldermoor").differences.join(), /differs from the preview/);
});

test("a policy for a different institution is refused", async () => {
  const p = loaded();
  const ald = DESKS.find((d) => d.slug === "aldermoor");
  p.recordConsent(new URL(ald.origin).host, "allow");
  const other = JSON.parse(readFileSync(new URL("../../data/larchfield-policy.json", import.meta.url)));
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => other });
  try { assert.equal((await p.recompute("aldermoor")).ok, false); } finally { globalThis.fetch = realFetch; }
  assert.equal(p.status.get("aldermoor").state, "error");
});

test("review request is simulated and needs an assessment first", () => {
  const p = loaded();
  assert.equal(p.requestReview({ institution: "Aldermoor University" }).ok, false);
});

test("no credits are shown when the desk's own tool failed, even if its agent replied", async () => {
  // Seen live on 22 December 2026: the tool failed to fetch and the agent said it could not assess.
  const p = loaded();
  const bwt = DESKS.find((d) => d.slug === "brightwater");
  const host = new URL(bwt.origin).host;
  const policy = JSON.parse(readFileSync(new URL("../../data/brightwater-policy.json", import.meta.url)));
  const realFetch = globalThis.fetch;
  let fetches = 0;
  globalThis.fetch = async () => { fetches++; if (fetches === 1) throw new TypeError("Failed to fetch"); return { ok: true, json: async () => policy }; };
  try {
    p.recordConsent(host, "allow");
    p.startDesk(host);
    p.recordToolResult(host, '{"action":"x","status":"unknown","error":"Failed to fetch"}');
    assert.equal((await p.finishDesk(host)).ok, false);
    assert.equal(p.results.has("brightwater"), false);
    assert.equal(p.status.get("brightwater").state, "error");
    assert.equal(fetches, 0);
    p.startDesk(host);
    p.recordToolResult(host, '{"action":"x","status":"succeeded","result":{"answer_text":"CREDI');
    assert.equal((await p.finishDesk(host)).ok, true, "one dropped policy fetch is retried");
    assert.equal(p.results.get("brightwater").totals.credits_granted, 45);
  } finally { globalThis.fetch = realFetch; }
});

test("recorded run: labelled for the agent, matches the engine, and never mixes with live answers", async () => {
  const { RECORDED } = await import(new URL("../../dist/planner/js/recorded.js", import.meta.url).href);
  const real = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (u) => { urls.push(String(u)); return { ok: true, json: async () => transcript }; };
  try {
    const p = new Planner();
    await p.loadRecorded(RECORDED);
    assert.equal(urls.length, 1, "only the page's own sample transcript is read");
    assert.match(urls[0], /demo-transcript\.json$/);
    assert.equal(p.results.get("aldermoor").totals.credits_granted, 30);
    assert.equal(p.results.get("brightwater").totals.credits_granted, 45);
    assert.equal(p.results.has("larchfield"), false);
    assert.match(p.comparison().recorded_run, /22 December 2026/);
    p.recordConsent(new URL(DESKS[2].origin).host, "allow");
    assert.equal(p.recorded, null);
    assert.equal(p.results.size, 0);
    assert.equal(p.comparison().recorded_run, undefined);
  } finally { globalThis.fetch = real; }
});
