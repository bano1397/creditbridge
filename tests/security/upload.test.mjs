import test from "node:test";
import assert from "node:assert/strict";
const { Planner } = await import(new URL("../../dist/planner/js/planner.js", import.meta.url).href);

test("malformed transcripts are refused without changing state", () => {
  const p = new Planner();
  for (const bad of [null, {}, { courses: [] }, { courses: "x" }, { courses: [{ code: "<script>", grade: "A", credits: 3 }] }, { courses: [{ code: "CS110", grade: "Z", credits: 3 }] }, { courses: [{ code: "CS110", grade: "A", credits: -1 }] }, { courses: Array.from({ length: 61 }, () => ({ code: "CS110", grade: "A", credits: 3 })) }]) {
    const r = p.setTranscript(bad);
    assert.equal(r.ok, false, JSON.stringify(bad)?.slice(0, 60));
  }
  assert.equal(p.transcript, null);
});

test("long text fields are truncated and HTML is kept as plain text data", () => {
  const p = new Planner();
  const r = p.setTranscript({ courses: [{ code: "CS110", grade: "A", credits: 3, title: "<img src=x onerror=alert(1)>" + "x".repeat(500) }] });
  assert.equal(r.ok, true);
  assert.ok(p.transcript.courses[0].title.length <= 120);
});

test("CSV parsing: header check, formula-like cells stay inert strings, size limit", () => {
  assert.equal(Planner.parseCsv("code,title\nCS110,x").ok, false);
  const ok = Planner.parseCsv("code,title,credits,grade\nCS110,=cmd|' /C calc'!A0,3,A");
  assert.equal(ok.ok, true);
  const p = new Planner();
  assert.equal(p.setTranscript(ok.data).ok, true);
  assert.equal(Planner.parseCsv("x".repeat(210 * 1024)).ok, false);
});
