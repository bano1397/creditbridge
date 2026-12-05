// CreditBridge transfer engine.
// Pure, deterministic functions: no network, no DOM, no clock, no randomness.
// The same file is copied into every desk site and the planner (scripts/sync.mjs),
// so an institution's agent and the student's planner compute identical results
// from the institution's published policy.json.

export const ENGINE_VERSION = "1.0.0";

/** Letter grades on a 4.0 scale. "P" and "NP" are pass/fail and have no points. */
export const GRADE_POINTS = Object.freeze({
  "A+": 4.0, A: 4.0, "A-": 3.7,
  "B+": 3.3, B: 3.0, "B-": 2.7,
  "C+": 2.3, C: 2.0, "C-": 1.7,
  "D+": 1.3, D: 1.0, "D-": 0.7,
  F: 0.0,
});

export const OUTCOMES = Object.freeze({
  DIRECT: "direct",
  ELECTIVE: "elective",
  NOT_RECOGNISED: "not_recognised",
  UNCERTAIN: "uncertain",
});

const CODE_RE = /^([A-Z]{2,5})(\d{3}[A-Z]?)$/;

/**
 * Normalise a course code: upper case, no spaces or dashes. "cs-101" → "CS101".
 * @param {unknown} raw
 * @returns {string|null} The code, or null when it is not a valid code.
 */
export function normaliseCode(raw) {
  if (typeof raw !== "string") return null;
  const code = raw.toUpperCase().replace(/[\s\-_.]/g, "");
  return CODE_RE.test(code) ? code : null;
}

/**
 * Normalise a grade. Returns {grade, points, passFail} or null for unknown grades.
 * @param {unknown} raw
 */
export function normaliseGrade(raw) {
  if (typeof raw !== "string") return null;
  const grade = raw.trim().toUpperCase();
  if (grade === "P" || grade === "PASS") return { grade: "P", points: null, passFail: true, passed: true };
  if (grade === "NP" || grade === "FAIL") return { grade: "NP", points: null, passFail: true, passed: false };
  if (Object.hasOwn(GRADE_POINTS, grade)) {
    return { grade, points: GRADE_POINTS[grade], passFail: false, passed: GRADE_POINTS[grade] > 0 };
  }
  return null;
}

/**
 * Build the canonical request a student's planner sends to a desk.
 * Only the source institution code and each course's code and grade: never a name,
 * student ID or date of birth.
 * @param {string} source Source institution code, such as "WMC".
 * @param {{code:string, grade:string}[]} courses
 * @returns {string}
 */
export function buildRequest(source, courses) {
  const list = courses.map((c) => `${normaliseCode(c.code) ?? c.code} ${String(c.grade).trim().toUpperCase()}`);
  return `Assess transfer from ${source}: ${list.join(", ")}`;
}

/**
 * Parse a request written by buildRequest, tolerating spacing and case changes a model
 * may introduce. Unparseable fragments are reported, not dropped silently.
 * @param {string} text
 * @returns {{source:string|null, courses:{code:string, grade:string}[], rejected:string[]}}
 */
export function parseRequest(text) {
  const result = { source: null, courses: [], rejected: [] };
  if (typeof text !== "string") return result;
  const m = text.match(/from\s+([A-Za-z]{2,10})\s*:\s*([\s\S]*)$/i);
  if (!m) return result;
  result.source = m[1].toUpperCase();
  for (const part of m[2].split(/[,;\n]+/)) {
    const frag = part.trim().replace(/[.)]+$/, "");
    if (!frag) continue;
    const pm = frag.match(/^([A-Za-z]{2,5}[\s-]?\d{3}[A-Za-z]?)\s*[:=]?\s*([A-Za-z][+-]?|NP|PASS|FAIL)$/i);
    const code = pm ? normaliseCode(pm[1]) : null;
    const grade = pm ? normaliseGrade(pm[2]) : null;
    if (code && grade) result.courses.push({ code, grade: grade.grade });
    else result.rejected.push(frag);
  }
  return result;
}

/**
 * Check that a policy object has the fields the engine needs. Throws on problems so a
 * malformed policy never produces a result.
 * @param {any} policy
 */
export function validatePolicy(policy) {
  const errors = [];
  if (!policy || typeof policy !== "object") throw new Error("Policy is not an object.");
  if (!policy.institution?.id || !policy.institution?.name) errors.push("institution.id and institution.name are required");
  const r = policy.rules;
  if (!r) errors.push("rules are required");
  else {
    if (!normaliseGrade(r.min_grade)) errors.push("rules.min_grade must be a letter grade");
    if (!Number.isInteger(r.max_transfer_credits) || r.max_transfer_credits < 0) errors.push("rules.max_transfer_credits must be a non-negative integer");
    if (typeof r.accept_pass_fail !== "boolean") errors.push("rules.accept_pass_fail must be true or false");
    for (const key of ["clause_min_grade", "clause_pass_fail", "clause_cap", "clause_unlisted", "clause_failed"]) {
      if (!r[key]) errors.push(`rules.${key} is required`);
    }
  }
  if (!Array.isArray(policy.clauses)) errors.push("clauses must be an array");
  const clauseIds = new Set((policy.clauses || []).map((c) => c.id));
  if (r) {
    for (const key of ["clause_min_grade", "clause_pass_fail", "clause_cap", "clause_unlisted", "clause_failed", "clause_lab"]) {
      if (r[key] && !clauseIds.has(r[key])) errors.push(`rules.${key} names unknown clause ${r[key]}`);
    }
  }
  if (!policy.articulation || typeof policy.articulation !== "object") errors.push("articulation is required");
  else {
    for (const [src, table] of Object.entries(policy.articulation)) {
      for (const [code, entry] of Object.entries(table)) {
        if (!normaliseCode(code)) errors.push(`articulation.${src}.${code}: invalid code`);
        if (!["direct", "elective", "none"].includes(entry.type)) errors.push(`articulation.${src}.${code}: type must be direct, elective or none`);
        if (!Number.isInteger(entry.credits) || entry.credits <= 0) errors.push(`articulation.${src}.${code}: credits must be a positive integer`);
        if (!entry.clause || !clauseIds.has(entry.clause)) errors.push(`articulation.${src}.${code}: clause missing or unknown`);
        if (entry.type === "direct" && !entry.equivalent) errors.push(`articulation.${src}.${code}: direct needs an equivalent`);
      }
    }
  }
  if (errors.length) throw new Error(`Invalid policy: ${errors.join("; ")}`);
  return true;
}

/**
 * Evaluate courses against one institution's published policy.
 * Rules, in order, per course:
 *   1. unknown grade → uncertain (needs manual review)
 *   2. failing grade (F, NP) → not recognised (clause_failed)
 *   3. pass/fail grade when the policy does not accept it → not recognised
 *   4. not in the articulation table → uncertain (no published equivalency; never guessed
 *      from the title)
 *   5. table type "none" → not recognised (that entry's clause)
 *   6. lab course whose entry says lab_required and the source course had no lab → not recognised
 *   7. letter grade below min_grade → not recognised
 *   8. otherwise direct or elective
 * Then the credit cap: credits are granted in the order the courses were given, direct
 * before elective; credits that would exceed max_transfer_credits are not recognised
 * (clause_cap). Credits granted never exceed the cap.
 * @param {any} policy
 * @param {string} source
 * @param {{code:string, grade:string}[]} courses
 */
export function evaluate(policy, source, courses) {
  validatePolicy(policy);
  const rules = policy.rules;
  const clauses = Object.fromEntries(policy.clauses.map((c) => [c.id, c.text]));
  const table = policy.articulation[source] || {};
  const minPoints = normaliseGrade(rules.min_grade).points;
  const seen = new Set();
  const outcomes = [];

  for (const input of courses) {
    const code = normaliseCode(input.code);
    const g = normaliseGrade(input.grade);
    const base = { code: code ?? String(input.code), grade: g?.grade ?? String(input.grade), credits: 0, credits_granted: 0, equivalent: null, clauses: [], reason: "" };
    if (!code) {
      outcomes.push({ ...base, outcome: OUTCOMES.UNCERTAIN, reason: "The course code is not in a recognised format." });
      continue;
    }
    if (seen.has(code)) {
      outcomes.push({ ...base, outcome: OUTCOMES.UNCERTAIN, reason: "This course appears more than once; only the first entry is assessed." });
      continue;
    }
    seen.add(code);
    const entry = table[code];
    const credits = entry?.credits ?? 0;
    const title = entry?.title ?? null;
    const row = { ...base, title, credits };
    if (!g) {
      outcomes.push({ ...row, outcome: OUTCOMES.UNCERTAIN, reason: "The grade is not a recognised grade." });
      continue;
    }
    if (!g.passed) {
      outcomes.push({ ...row, outcome: OUTCOMES.NOT_RECOGNISED, clauses: [rules.clause_failed], reason: "Failed courses do not transfer." });
      continue;
    }
    if (g.passFail && !rules.accept_pass_fail) {
      outcomes.push({ ...row, outcome: OUTCOMES.NOT_RECOGNISED, clauses: [rules.clause_pass_fail], reason: "Pass/fail grades are not accepted for transfer credit." });
      continue;
    }
    if (!entry) {
      outcomes.push({ ...row, outcome: OUTCOMES.UNCERTAIN, clauses: [rules.clause_unlisted], reason: `No published equivalency for ${source} ${code}. A registrar must review the syllabus.` });
      continue;
    }
    if (entry.type === "none") {
      outcomes.push({ ...row, outcome: OUTCOMES.NOT_RECOGNISED, clauses: [entry.clause], reason: entry.note || "This course is listed as not transferable." });
      continue;
    }
    if (entry.lab_required && !entry.source_has_lab) {
      outcomes.push({ ...row, outcome: OUTCOMES.NOT_RECOGNISED, clauses: [rules.clause_lab, entry.clause].filter(Boolean), reason: "This science course needs a laboratory component, which the source course did not include." });
      continue;
    }
    if (!g.passFail && g.points < minPoints) {
      outcomes.push({ ...row, outcome: OUTCOMES.NOT_RECOGNISED, clauses: [rules.clause_min_grade], reason: `Grade ${g.grade} is below the minimum ${rules.min_grade}.` });
      continue;
    }
    outcomes.push({
      ...row,
      outcome: entry.type === "direct" ? OUTCOMES.DIRECT : OUTCOMES.ELECTIVE,
      equivalent: entry.type === "direct" ? entry.equivalent : (entry.equivalent || "General elective"),
      clauses: [entry.clause],
      reason: entry.type === "direct" ? `Counts as ${entry.equivalent}.` : "Counts as elective credit, not as a specific course.",
    });
  }

  // Credit cap: direct first, then elective, each in input order.
  let granted = 0;
  const order = [
    ...outcomes.filter((o) => o.outcome === OUTCOMES.DIRECT),
    ...outcomes.filter((o) => o.outcome === OUTCOMES.ELECTIVE),
  ];
  for (const o of order) {
    if (granted + o.credits <= rules.max_transfer_credits) {
      o.credits_granted = o.credits;
      granted += o.credits;
    } else {
      o.outcome = OUTCOMES.NOT_RECOGNISED;
      o.credits_granted = 0;
      o.clauses = [rules.clause_cap];
      o.reason = `The transfer credit limit of ${rules.max_transfer_credits} credits has been reached.`;
      o.equivalent = null;
    }
  }

  for (const o of outcomes) {
    o.evidence = o.clauses.map((id) => ({ id, text: clauses[id] ?? null }));
  }

  const sum = (outcome) => outcomes.filter((o) => o.outcome === outcome).reduce((s, o) => s + o.credits, 0);
  return {
    engine_version: ENGINE_VERSION,
    institution: { id: policy.institution.id, name: policy.institution.name },
    policy_version: policy.version ?? null,
    source,
    outcomes,
    totals: {
      courses: outcomes.length,
      credits_granted: granted,
      direct_credits: sum(OUTCOMES.DIRECT),
      elective_credits: sum(OUTCOMES.ELECTIVE),
      not_recognised_courses: outcomes.filter((o) => o.outcome === OUTCOMES.NOT_RECOGNISED).length,
      uncertain_courses: outcomes.filter((o) => o.outcome === OUTCOMES.UNCERTAIN).length,
      max_transfer_credits: rules.max_transfer_credits,
    },
  };
}

/**
 * Compare results from several institutions course by course.
 * A course is a disagreement when the institutions do not all give the same outcome
 * class (credit vs no credit vs uncertain), or give different direct equivalents.
 * @param {ReturnType<typeof evaluate>[]} results
 */
export function findDisagreements(results) {
  if (results.length < 2) return [];
  const byCode = new Map();
  for (const r of results) {
    for (const o of r.outcomes) {
      if (!byCode.has(o.code)) byCode.set(o.code, []);
      byCode.get(o.code).push({ institution: r.institution.name, outcome: o.outcome, equivalent: o.equivalent, reason: o.reason, clauses: o.clauses });
    }
  }
  const klass = (o) => (o === OUTCOMES.DIRECT || o === OUTCOMES.ELECTIVE ? "credit" : o);
  const out = [];
  for (const [code, views] of byCode) {
    const classes = new Set(views.map((v) => klass(v.outcome)));
    const kinds = new Set(views.map((v) => v.outcome));
    if (classes.size > 1 || kinds.size > 1) out.push({ code, views });
  }
  return out;
}

/**
 * Rank institutions by credits granted, then by fewer uncertain courses.
 * @param {ReturnType<typeof evaluate>[]} results
 */
export function rankPathways(results) {
  return [...results]
    .sort((a, b) => b.totals.credits_granted - a.totals.credits_granted || a.totals.uncertain_courses - b.totals.uncertain_courses || a.institution.name.localeCompare(b.institution.name))
    .map((r, i) => ({
      rank: i + 1,
      institution: r.institution.name,
      credits_granted: r.totals.credits_granted,
      uncertain_courses: r.totals.uncertain_courses,
      to_review: r.outcomes.filter((o) => o.outcome === OUTCOMES.UNCERTAIN).map((o) => o.code),
      not_recognised: r.outcomes.filter((o) => o.outcome === OUTCOMES.NOT_RECOGNISED).map((o) => o.code),
    }));
}

/**
 * Compare totals an agent reported with the engine's own result.
 * @param {ReturnType<typeof evaluate>} computed
 * @param {{credits_granted?: number, uncertain_courses?: number, not_recognised_courses?: number}} reported
 * @returns {{matches: boolean, differences: string[]}}
 */
export function verifyReported(computed, reported) {
  const differences = [];
  for (const key of ["credits_granted", "uncertain_courses", "not_recognised_courses"]) {
    if (reported?.[key] === undefined || reported[key] === null) continue;
    if (Number(reported[key]) !== computed.totals[key]) {
      differences.push(`${key}: agent said ${reported[key]}, published policy gives ${computed.totals[key]}`);
    }
  }
  return { matches: differences.length === 0, differences };
}
