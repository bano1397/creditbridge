// The student's planner. The transcript lives only in this page's memory.
// Every number shown comes from the transfer engine applied to each institution's
// published policy, fetched only after the student allowed that institution.
import { buildRequest, evaluate, findDisagreements, rankPathways, validatePolicy, normaliseCode, normaliseGrade } from "./engine.js";
import { DESKS, SOURCE } from "./desks.js";

const MAX_UPLOAD_BYTES = 200 * 1024;
const MAX_COURSES = 60;

export class Planner {
  constructor() {
    this.transcript = null;      // {student, source, courses[]}
    this.selected = new Set(DESKS.map((d) => d.slug));
    this.consent = new Map();    // host -> "allow" | "always" | "decline"
    this.status = new Map();     // slug -> {state, detail}
    this.results = new Map();    // slug -> engine result (recomputed here)
    this.toolRan = new Set();    // slugs whose own assessment tool succeeded in this request
    this.reported = new Map();   // slug -> {source: "desk-tool"|"agent", totals}
    this.sentRequests = new Map(); // slug -> request text the runtime actually sent
    this.recorded = null;        // details of the recorded run while it is on screen
    this.reviews = [];
    this.listeners = new Set();
  }

  onChange(fn) { this.listeners.add(fn); }
  changed() { for (const fn of this.listeners) fn(this); }

  static deskByHost(host) {
    return DESKS.find((d) => new URL(d.origin).host === host) || null;
  }

  /** Load the labelled demonstration transcript. */
  async loadSample() {
    const r = await fetch(new URL("../data/demo-transcript.json", import.meta.url));
    this.setTranscript(await r.json());
  }

  /**
   * Validate and set a transcript object. Refuses bad input without changing state.
   * @returns {{ok: true} | {ok: false, reason: string}}
   */
  setTranscript(data) {
    const check = Planner.validateTranscript(data);
    if (!check.ok) return check;
    this.transcript = check.transcript;
    this.clearRun();
    this.changed();
    return { ok: true };
  }

  /** Forget the last comparison, live or recorded. */
  clearRun() {
    this.recorded = null;
    this.results.clear(); this.reported.clear(); this.status.clear(); this.sentRequests.clear(); this.toolRan.clear();
  }

  /** Show a recorded run of the sample transcript. No institution is contacted. */
  async loadRecorded(rec) {
    await this.loadSample();
    this.recorded = { date: rec.date, model: rec.model, seconds: rec.seconds, advisor: rec.advisor };
    this.selected = new Set(DESKS.map((d) => d.slug));
    for (const [slug, result] of Object.entries(rec.results)) {
      this.results.set(slug, result);
      this.reported.set(slug, { kind: "recorded", totals: result.totals });
      this.status.set(slug, { state: "done", detail: "Answered and matched its published policy in the recorded run." });
    }
    for (const slug of rec.declined) this.status.set(slug, { state: "declined", detail: "Declined in the recorded run, so it was not asked." });
    this.changed();
  }

  static validateTranscript(data) {
    if (!data || typeof data !== "object" || !Array.isArray(data.courses)) return { ok: false, reason: "The file must contain a courses list." };
    if (data.courses.length === 0) return { ok: false, reason: "The transcript has no courses." };
    if (data.courses.length > MAX_COURSES) return { ok: false, reason: `At most ${MAX_COURSES} courses are supported.` };
    const courses = [];
    for (const [i, c] of data.courses.entries()) {
      const code = normaliseCode(c?.code);
      const grade = normaliseGrade(c?.grade);
      if (!code) return { ok: false, reason: `Row ${i + 1}: course code "${String(c?.code ?? "").slice(0, 20)}" is not valid (example: CS110).` };
      if (!grade) return { ok: false, reason: `Row ${i + 1}: grade "${String(c?.grade ?? "").slice(0, 5)}" is not a recognised grade.` };
      const credits = Number(c.credits);
      if (!Number.isFinite(credits) || credits <= 0 || credits > 12) return { ok: false, reason: `Row ${i + 1}: credits must be a number from 1 to 12.` };
      courses.push({ code, grade: grade.grade, credits, title: String(c.title ?? "").slice(0, 120), term: String(c.term ?? "").slice(0, 30), description: String(c.description ?? "").slice(0, 400) });
    }
    const source = String(data.source ?? SOURCE.id).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 10) || SOURCE.id;
    return { ok: true, transcript: { demo: data.demo === true, source, student: data.student ?? null, courses } };
  }

  /** Parse CSV text with header code,title,credits,grade[,term,description]. */
  static parseCsv(text) {
    if (typeof text !== "string" || text.length > MAX_UPLOAD_BYTES) return { ok: false, reason: "The file is too large (max 200 KB)." };
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return { ok: false, reason: "The CSV needs a header row and at least one course." };
    const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
    for (const need of ["code", "credits", "grade"]) if (!head.includes(need)) return { ok: false, reason: `The CSV header must include "${need}".` };
    const courses = lines.slice(1).map((line) => {
      const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""]));
    });
    return { ok: true, data: { courses } };
  }

  setSelected(slugs) {
    const valid = slugs.filter((s) => DESKS.some((d) => d.slug === s)).slice(0, 3);
    this.selected = new Set(valid);
    this.changed();
  }

  selectedDesks() { return DESKS.filter((d) => this.selected.has(d.slug)); }

  /** The exact text each selected institution will receive. No identity fields. */
  requestText() {
    if (!this.transcript) return null;
    return buildRequest(this.transcript.source, this.transcript.courses.map((c) => ({ code: c.code, grade: c.grade })));
  }

  summary() {
    if (!this.transcript) return { ok: false, reason: "No transcript loaded yet. Ask the student to load the sample or upload one." };
    const t = this.transcript;
    return {
      ok: true,
      demonstration_data: t.demo,
      source_institution: t.source,
      course_count: t.courses.length,
      total_credits: t.courses.reduce((s, c) => s + c.credits, 0),
      courses: t.courses.map((c) => ({ code: c.code, title: c.title, credits: c.credits, grade: c.grade, term: c.term })),
    };
  }

  prepare() {
    if (!this.transcript) return { ok: false, reason: "No transcript loaded yet." };
    const desks = this.selectedDesks();
    if (!desks.length) return { ok: false, reason: "No institution is selected." };
    return {
      ok: true,
      request: this.requestText(),
      institutions: desks.map((d) => ({ name: d.name, tool: d.network, network_url: d.url, page: `${d.origin}/` })),
      instruction: "Call each listed institution's tool once, with request exactly as given.",
    };
  }

  /** Called by the consent hook: remember the student's decision per host. */
  recordConsent(host, decision) {
    if (this.recorded) this.clearRun(); // live answers never mix with recorded ones
    this.consent.set(host, decision);
    const d = Planner.deskByHost(host);
    if (d) this.setStatus(d.slug, decision === "decline" ? "declined" : "asking", decision === "decline" ? "You declined, so this institution was not asked." : "Asking the institution's own agent…");
  }

  setStatus(slug, state, detail) { this.status.set(slug, { state, detail }); this.changed(); }

  /** Remember the request the runtime actually sent to a desk (from the trace). */
  recordSent(host, text) {
    const d = Planner.deskByHost(host);
    if (d) { this.sentRequests.set(d.slug, text); this.changed(); }
  }

  /** Parse a CREDITBRIDGE-TOTALS line produced by a desk's own code or agent. */
  static parseTotals(text) {
    const m = String(text || "").match(/CREDITBRIDGE-TOTALS([^\n"]*)/);
    if (!m) return null;
    const get = (k) => { const x = m[1].match(new RegExp(`${k}=(\\d+)`)); return x ? Number(x[1]) : null; };
    const inst = m[1].match(/institution=([A-Z]+)/);
    return { institution: inst ? inst[1] : null, courses: get("courses"), credits_granted: get("granted"), not_recognised_courses: get("not_recognised"), uncertain_courses: get("uncertain") };
  }

  recordReported(host, kind, text) {
    const d = Planner.deskByHost(host);
    const totals = Planner.parseTotals(text);
    if (!d || !totals) return;
    if (kind === "desk-tool" || !this.reported.has(d.slug)) this.reported.set(d.slug, { kind, totals });
    this.changed();
  }

  /** A new request to a desk starts: forget what the last one reported. */
  startDesk(host) {
    const d = Planner.deskByHost(host);
    if (!d) return;
    this.toolRan.delete(d.slug); this.reported.delete(d.slug); this.results.delete(d.slug);
  }

  /** Did the desk's own assessment tool succeed? The preview starts with the runtime's result envelope. */
  recordToolResult(host, preview) {
    const d = Planner.deskByHost(host);
    if (d && /"status":"succeeded"/.test(preview || "")) this.toolRan.add(d.slug);
  }

  /**
   * A desk's agent finished. Only when the desk's own tool ran is there an assessment to
   * check. Otherwise the page says so and shows no credits, so our own calculation is
   * never presented as an answer the institution did not give.
   */
  async finishDesk(host) {
    const d = Planner.deskByHost(host);
    if (!d) return { ok: false };
    if (!this.toolRan.has(d.slug)) {
      this.results.delete(d.slug);
      this.setStatus(d.slug, "error", "This institution's agent replied, but its assessment did not run, so there is no result. Check your connection, then ask again.");
      return { ok: false, reason: "assessment did not run" };
    }
    return this.recompute(d.slug);
  }

  /**
   * Recompute a desk's result from its published policy. Only after the student allowed
   * that institution, so the page contacts no institution the student declined.
   */
  async recompute(slug) {
    const d = DESKS.find((x) => x.slug === slug);
    const host = new URL(d.origin).host;
    const decision = this.consent.get(host);
    if (decision !== "allow" && decision !== "always") return { ok: false, reason: "Not allowed by the student." };
    try {
      const load = () => fetch(`${d.origin}/policy.json`, { credentials: "omit", cache: "no-store" });
      const r = await load().catch(async () => { await new Promise((ok) => setTimeout(ok, 700)); return load(); }); // one retry: a public read
      if (!r.ok) throw new Error(`policy.json answered ${r.status}`);
      const policy = await r.json();
      validatePolicy(policy);
      if (policy.institution.id !== d.id) throw new Error("The policy belongs to a different institution.");
      const result = evaluate(policy, this.transcript.source, this.transcript.courses.map((c) => ({ code: c.code, grade: c.grade })));
      this.results.set(slug, result);
      this.setStatus(slug, "done", "Assessment received and checked against the published policy.");
      return { ok: true };
    } catch (e) {
      this.setStatus(slug, "error", `Could not read the published policy: ${e.message}`);
      return { ok: false, reason: e.message };
    }
  }

  verification(slug) {
    const r = this.results.get(slug);
    const rep = this.reported.get(slug);
    if (!r || !rep) return { state: "unverified", differences: [] };
    const diffs = [];
    for (const k of ["credits_granted", "not_recognised_courses", "uncertain_courses"]) {
      if (rep.totals[k] !== null && rep.totals[k] !== r.totals[k]) diffs.push(`${k.replaceAll("_", " ")}: desk said ${rep.totals[k]}, published policy gives ${r.totals[k]}`);
    }
    const sent = this.sentRequests.get(slug);
    if (sent !== undefined && sent.trim() !== this.requestText()) diffs.push("The request the agent sent differs from the preview you approved.");
    return { state: diffs.length ? "mismatch" : "verified", differences: diffs, kind: rep.kind };
  }

  comparison() {
    const results = [...this.results.values()];
    return {
      ok: results.length > 0,
      ...(this.recorded ? { recorded_run: `These results are from a recorded run on ${this.recorded.date}. Tell the student they are not live.` } : {}),
      preliminary_notice: "Preliminary assessments from each institution's published policy. Only each institution's registrar makes the official decision.",
      institutions: [...this.results.entries()].map(([slug, r]) => ({ name: r.institution.name, totals: r.totals, verification: this.verification(slug).state })),
      disagreements: findDisagreements(results).map((d) => ({ code: d.code, views: d.views.map((v) => `${v.institution}: ${v.outcome}${v.equivalent ? ` (${v.equivalent})` : ""} – ${v.reason} [${v.clauses.join(" ")}]`) })),
      pathways: rankPathways(results),
    };
  }

  checkReview(institutionName) {
    const entry = [...this.results.entries()].find(([, r]) => r.institution.name === institutionName);
    if (!entry) return { ok: false, reason: `There is no assessment from ${institutionName} yet. Compare first.` };
    const [, r] = entry;
    return { ok: true, institution: r.institution.name, courses: r.outcomes.filter((o) => o.outcome === "uncertain" || o.outcome === "not_recognised").map((o) => o.code) };
  }

  /** Simulated: no message is sent anywhere. Returns a DEMO reference. */
  requestReview({ institution }) {
    const check = this.checkReview(institution);
    if (!check.ok) return check;
    const reference = `DEMO-${String(this.reviews.length + 1).padStart(3, "0")}`;
    this.reviews.push({ reference, institution, courses: check.courses });
    this.changed();
    return { ok: true, simulated: true, reference, institution, courses: check.courses, note: "Demonstration only: nothing was sent. A real integration would send these course codes to the registrar." };
  }
}

export const App = { page: new Planner(), deskNames: DESKS.map((d) => d.name), ready: null };
