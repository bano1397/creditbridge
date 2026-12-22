// Desk logic shared by the page, its actions and its bridge. No DOM access here,
// so the bridge's hidden frame (which has no page) can use it too.
import { evaluate, parseRequest, validatePolicy, ENGINE_VERSION } from "./engine.js";

const POLICY_URL = new URL("../policy.json", import.meta.url).href;
let cached = null;

export class DeskCore {
  /** Load and validate this institution's published policy. */
  static async policy() {
    if (!cached) {
      const load = () => fetch(POLICY_URL, { credentials: "omit" });
      // One retry on a dropped connection. Safe, because this only reads a public file.
      const response = await load().catch(async () => { await new Promise((ok) => setTimeout(ok, 700)); return load(); });
      if (!response.ok) throw new Error(`policy.json answered ${response.status}`);
      const policy = await response.json();
      validatePolicy(policy);
      cached = policy;
    }
    return cached;
  }

  /** A short public summary of the policy, for agents and people. */
  static async summary() {
    const p = await DeskCore.policy();
    return {
      institution: p.institution.name,
      fictional: p.institution.fictional === true,
      notice: p.notice,
      policy_version: p.version,
      effective: p.effective,
      rules: {
        minimum_grade: p.rules.min_grade,
        pass_fail_accepted: p.rules.accept_pass_fail,
        maximum_transfer_credits: p.rules.max_transfer_credits,
      },
      sources_with_tables: Object.keys(p.articulation),
      clauses: p.clauses,
      policy_url: POLICY_URL,
    };
  }

  /**
   * Assess a request such as "Assess transfer from WMC: CS110 A, MATH151 B".
   * Returns {ok:false, reason} when nothing can be assessed.
   */
  static async assess(requestText) {
    const p = await DeskCore.policy();
    const parsed = parseRequest(requestText);
    if (!parsed.source || parsed.courses.length === 0) {
      return { ok: false, reason: "The request must look like: Assess transfer from WMC: CS110 A, MATH151 B+" };
    }
    if (!p.articulation[parsed.source]) {
      return { ok: false, reason: `${p.institution.name} publishes no transfer table for ${parsed.source}. Every course would need a registrar review.` };
    }
    const r = evaluate(p, parsed.source, parsed.courses);
    const t = r.totals;
    const summary_line = `CREDITBRIDGE-TOTALS institution=${p.institution.id} courses=${t.courses} granted=${t.credits_granted} not_recognised=${t.not_recognised_courses} uncertain=${t.uncertain_courses} cap=${t.max_transfer_credits}`;
    const group = (kind, fmt) => r.outcomes.filter((o) => o.outcome === kind).map(fmt).join(", ") || "none";
    // A ready-written answer, built only from the policy result, so even a small model can relay it faithfully.
    const answer_text = [
      summary_line,
      `${r.institution.name}: ${t.credits_granted} of ${t.max_transfer_credits} possible transfer credits.`,
      `Direct equivalents: ${group("direct", (o) => `${o.code} → ${o.equivalent}`)}.`,
      `Elective credit: ${group("elective", (o) => `${o.code} [${o.clauses.join(" ")}]`)}.`,
      `Not recognised: ${group("not_recognised", (o) => `${o.code} [${o.clauses.join(" ")}]`)}.`,
      `Needs registrar review: ${group("uncertain", (o) => `${o.code} [${o.clauses.join(" ")}]`)}.`,
      parsed.rejected.length ? `Not understood: ${parsed.rejected.join(", ")}.` : null,
      `Preliminary assessment under ${r.institution.name}'s published policy. Only the Registrar makes the official decision.`,
    ].filter(Boolean).join("\n");
    return {
      // summary_line comes first so it is visible in trace previews.
      // answer_text starts with the summary line, so trace previews still show the totals.
      answer_text,
      ok: true,
      summary_line,
      institution: r.institution.name,
      notice: p.notice,
      engine_version: ENGINE_VERSION,
      policy_version: r.policy_version,
      totals: t,
      not_understood: parsed.rejected,
      courses: r.outcomes.map((o) => ({
        code: o.code,
        grade: o.grade,
        outcome: o.outcome,
        equivalent: o.equivalent,
        credits_granted: o.credits_granted,
        clause: o.clauses.join(" "),
        reason: o.reason,
      })),
    };
  }
}
