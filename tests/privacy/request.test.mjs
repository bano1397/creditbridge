import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { Planner } = await import(new URL("../../dist/planner/js/planner.js", import.meta.url).href);
const transcript = JSON.parse(readFileSync(new URL("../../data/demo-transcript.json", import.meta.url)));

test("the request shared with institutions contains no identity fields", () => {
  const p = new Planner();
  p.setTranscript(transcript);
  const req = p.requestText();
  for (const secret of [transcript.student.name, transcript.student.student_id, transcript.student.date_of_birth, "Demo", "2005"]) {
    assert.ok(!req.includes(secret), `request leaks ${secret}`);
  }
  // Titles and descriptions are not shared either.
  assert.ok(!req.includes("Composition"));
});

test("the share preview and the request use one function", () => {
  const p = new Planner();
  p.setTranscript(transcript);
  assert.equal(p.requestText(), p.prepare().request);
});

test("the transcript summary given to agents omits the student's identity", () => {
  const p = new Planner();
  p.setTranscript(transcript);
  const s = JSON.stringify(p.summary());
  assert.ok(!s.includes(transcript.student.name) && !s.includes(transcript.student.student_id));
});

test("published files contain no transcript identity or secrets", () => {
  const files = ["dist/planner/agent-manifest.json", "dist/planner/creditbridge_planner.network.json", "dist/desks/aldermoor/aldermoor_transfer_desk.network.json", "dist/desks/aldermoor/policy.json"];
  for (const f of files) {
    const text = readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
    assert.ok(!/Demo Student|WMC-000000|sk-[A-Za-z0-9]{10,}|Bearer /.test(text), f);
  }
});
