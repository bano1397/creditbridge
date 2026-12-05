import test from "node:test";
import assert from "node:assert/strict";
import { engine as E, policies, pairs, transcript } from "../helpers.mjs";

test("normaliseCode handles case, spaces and dashes", () => {
  for (const raw of ["cs-101", " CS 101 ", "Cs101", "cs_101"]) assert.equal(E.normaliseCode(raw), "CS101");
  for (const bad of ["", "101", "C1", "CS1", "TOOLONG101", null, 5]) assert.equal(E.normaliseCode(bad), null);
});

test("normaliseGrade maps letters to points and pass/fail", () => {
  assert.equal(E.normaliseGrade("B+").points, 3.3);
  assert.equal(E.normaliseGrade(" a- ").grade, "A-");
  assert.deepEqual(E.normaliseGrade("P"), { grade: "P", points: null, passFail: true, passed: true });
  assert.equal(E.normaliseGrade("NP").passed, false);
  assert.equal(E.normaliseGrade("Z"), null);
});

test("demo transcript is 20 courses and 60 credits", () => {
  assert.equal(transcript.courses.length, 20);
  assert.equal(transcript.courses.reduce((s, c) => s + c.credits, 0), 60);
});

test("buildRequest round-trips through parseRequest", () => {
  const req = E.buildRequest("WMC", pairs);
  const parsed = E.parseRequest(req);
  assert.equal(parsed.source, "WMC");
  assert.deepEqual(parsed.courses, pairs);
  assert.deepEqual(parsed.rejected, []);
});

test("parseRequest tolerates model reformatting and reports junk", () => {
  const p = E.parseRequest("please assess transfer from wmc: cs 110 a, MATH-151 b+; PHYS101: B\n garbage here, ENG101 Q");
  assert.deepEqual(p.courses, [{ code: "CS110", grade: "A" }, { code: "MATH151", grade: "B+" }, { code: "PHYS101", grade: "B" }]);
  assert.deepEqual(p.rejected, ["garbage here", "ENG101 Q"]);
});

const outcome = (policy, code, grade) => E.evaluate(policy, "WMC", [{ code, grade }]).outcomes[0];

test("min grade rule: C- fails at Aldermoor (min C), passes at Brightwater (min C-)", () => {
  assert.equal(outcome(policies.aldermoor, "MATH152", "C-").outcome, "not_recognised");
  assert.deepEqual(outcome(policies.aldermoor, "MATH152", "C-").clauses, ["ALD-3.2"]);
  assert.equal(outcome(policies.brightwater, "MATH152", "C-").outcome, "direct");
});

test("pass/fail rule differs by institution", () => {
  assert.equal(outcome(policies.aldermoor, "BIO100", "P").outcome, "not_recognised");
  assert.equal(outcome(policies.larchfield, "BIO100", "P").outcome, "direct");
});

test("failed courses never transfer", () => {
  for (const p of Object.values(policies)) assert.equal(outcome(p, "CS110", "F").outcome, "not_recognised");
});

test("lab requirement: lecture-only physics is rejected at Aldermoor only", () => {
  const o = outcome(policies.aldermoor, "PHYS101", "A");
  assert.equal(o.outcome, "not_recognised");
  assert.ok(o.clauses.includes("ALD-3.4"));
  assert.equal(outcome(policies.aldermoor, "CHEM101", "B").outcome, "direct");
  assert.equal(outcome(policies.brightwater, "PHYS101", "A").outcome, "direct");
});

test("unlisted course is uncertain, never guessed from its title", () => {
  const o = outcome(policies.aldermoor, "CS295", "A");
  assert.equal(o.outcome, "uncertain");
  assert.equal(o.credits_granted, 0);
  assert.equal(outcome(policies.larchfield, "CS999", "A").outcome, "uncertain");
});

test("unknown grade is uncertain", () => {
  assert.equal(outcome(policies.larchfield, "CS110", "Q").outcome, "uncertain");
});

test("duplicate course is assessed once", () => {
  const r = E.evaluate(policies.larchfield, "WMC", [{ code: "CS110", grade: "A" }, { code: "cs-110", grade: "A" }]);
  assert.equal(r.totals.credits_granted, 3);
  assert.equal(r.outcomes[1].outcome, "uncertain");
});

test("credit cap is never exceeded and is cited", () => {
  const r = E.evaluate(policies.aldermoor, "WMC", pairs);
  assert.equal(r.totals.credits_granted, 30);
  assert.ok(r.outcomes.some((o) => o.clauses.includes("ALD-4.1")));
  for (const p of Object.values(policies)) {
    const t = E.evaluate(p, "WMC", pairs).totals;
    assert.ok(t.credits_granted <= p.rules.max_transfer_credits);
  }
});

test("every outcome with a clause cites a clause that exists, with its text", () => {
  for (const p of Object.values(policies)) {
    const ids = new Set(p.clauses.map((c) => c.id));
    for (const o of E.evaluate(p, "WMC", pairs).outcomes) {
      assert.ok(o.clauses.length > 0, `${o.code} has no clause`);
      for (const ev of o.evidence) {
        assert.ok(ids.has(ev.id));
        assert.ok(ev.text && ev.text.length > 10);
      }
    }
  }
});

test("demo fixture totals (regression)", () => {
  const got = Object.fromEntries(Object.entries(policies).map(([k, p]) => [k, E.evaluate(p, "WMC", pairs).totals.credits_granted]));
  assert.deepEqual(got, { aldermoor: 30, brightwater: 45, larchfield: 57 });
});

test("evaluation is deterministic", () => {
  const a = JSON.stringify(E.evaluate(policies.brightwater, "WMC", pairs));
  const b = JSON.stringify(E.evaluate(structuredClone(policies.brightwater), "WMC", structuredClone(pairs)));
  assert.equal(a, b);
});

test("disagreements found with each institution's reason; at least 3", () => {
  const rs = Object.values(policies).map((p) => E.evaluate(p, "WMC", pairs));
  const d = E.findDisagreements(rs);
  assert.ok(d.length >= 3);
  const phys = d.find((x) => x.code === "PHYS101");
  assert.equal(phys.views.length, 3);
  assert.ok(phys.views.every((v) => v.reason));
  assert.deepEqual(E.findDisagreements(rs.slice(0, 1)), []);
});

test("pathways ranked by credits then uncertainty", () => {
  const rs = Object.values(policies).map((p) => E.evaluate(p, "WMC", pairs));
  assert.deepEqual(E.rankPathways(rs).map((r) => r.institution), ["Larchfield College", "Brightwater Institute of Technology", "Aldermoor University"]);
});

test("verifyReported flags mismatches and accepts matches", () => {
  const r = E.evaluate(policies.aldermoor, "WMC", pairs);
  assert.equal(E.verifyReported(r, { credits_granted: 30 }).matches, true);
  const bad = E.verifyReported(r, { credits_granted: 33, uncertain_courses: 1 });
  assert.equal(bad.matches, false);
  assert.match(bad.differences[0], /agent said 33/);
});

test("validatePolicy rejects malformed policies", () => {
  assert.throws(() => E.validatePolicy(null));
  const broken = structuredClone(policies.aldermoor);
  broken.articulation.WMC.CS110.clause = "NOPE";
  assert.throws(() => E.evaluate(broken, "WMC", pairs), /unknown/);
  const b2 = structuredClone(policies.aldermoor);
  b2.rules.min_grade = "Z";
  assert.throws(() => E.validatePolicy(b2), /min_grade/);
});
