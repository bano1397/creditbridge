// Renders the planner page from App.page state. Text only: nothing is ever inserted as HTML.
import { App, Planner } from "./planner.js";
import { DESKS } from "./desks.js";
import { $, el, button, icon } from "./dom.js";
import { creditBridge } from "./bridge.js";
import { EXAMPLE } from "./example.js";
import { RECORDED } from "./recorded.js";

const LABEL = { direct: "Direct match", elective: "Elective credit", not_recognised: "Not recognised", uncertain: "Needs review" };
const MARK = { direct: "check", elective: "plus", not_recognised: "cross", uncertain: "help" };
const page = App.page;
const view = { focus: null, onlyDisagreements: true, bridgeKey: "", running: 0 };
const go = (id) => $(id).scrollIntoView({ block: "start" });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const deskFor = (institution) => DESKS.find((d) => d.name === institution);
const titleOf = (code) => page.transcript.courses.find((c) => c.code === code)?.title || "";

/* ---------- Transcript ---------- */
function renderTranscript() {
  const t = page.transcript;
  if (!t) return;
  const total = t.courses.reduce((s, c) => s + c.credits, 0);
  const terms = new Map();
  for (const c of t.courses) { const k = c.term || "Courses"; if (!terms.has(k)) terms.set(k, []); terms.get(k).push(c); }
  const summary = el("p", "sheet-summary", [el("strong", null, `${plural(t.courses.length, "course")}, ${total} credits`), ` from ${t.source}`]);
  if (t.demo) summary.append(el("span", "badge", "Demonstration data"));
  const sheet = el("div", "sheet"); sheet.tabIndex = 0; sheet.setAttribute("role", "region"); sheet.setAttribute("aria-label", "Courses by term");
  for (const [term, courses] of terms) {
    const list = el("ul", "term-list");
    for (const c of courses) {
      const grade = el("span", "grade", [el("span", "sr-only", "grade "), c.grade]);
      list.append(el("li", null, [el("span", "mono code", c.code), el("span", "title", c.title), el("span", "sr-only", `${c.credits} credits, `), grade]));
    }
    sheet.append(el("section", "term", [el("h3", null, [term, el("span", "muted", plural(courses.reduce((s, c) => s + c.credits, 0), "credit"))]), list]));
  }
  $("#transcript").replaceChildren(summary, sheet);
}

/* ---------- Universities and the request ---------- */
function renderDesks() {
  const box = $("#desk-cards");
  if (box.childElementCount) { for (const i of box.querySelectorAll("input")) i.checked = page.selected.has(i.value); return; }
  for (const d of DESKS) {
    const input = el("input"); input.type = "checkbox"; input.value = d.slug; input.checked = page.selected.has(d.slug);
    input.addEventListener("change", () => page.setSelected([...box.querySelectorAll("input:checked")].map((i) => i.value)));
    const label = el("label", `desk-row desk-${d.slug}`, [input, el("span", "swatch"), el("span", "desk-text", [el("span", "name", d.name), el("span", "host", new URL(d.origin).host)])]);
    box.append(label);
    const link = el("a", null, d.name); link.href = `${d.origin}/`; link.target = "_blank"; link.rel = "noopener";
    $("#site-links").append(el("li", `desk-${d.slug}`, [el("span", "swatch"), link, el("span", "muted small", new URL(d.origin).host)]));
  }
}

function renderShare() {
  const req = page.requestText();
  $("#share-preview").textContent = req ?? "Load a transcript first.";
  const n = page.selected.size;
  $("#compare").disabled = !req || n === 0 || view.running > 0;
  $("#compare").textContent = n ? `Ask ${n === 1 ? "1 university" : `${n} universities`}` : "Choose a university";
}

/** For a university that failed: ask only that one again. The other answers stay. */
const retryButton = (d, cls) => { const b = button(`btn ${cls} btn-small`, `Try ${d.short} again`, () => ask([d])); b.dataset.retry = d.slug; return b; };

/* ---------- Live progress: permission, answer, check ---------- */
const STAGES = ["You allow it", "Its agent answers", "We check the policy"];
const REACHED = { waiting: 0, asking: 1, done: 3, declined: 0, error: 1 };

function renderProgress() {
  const items = page.selectedDesks().map((d) => {
    const s = page.status.get(d.slug);
    const state = s?.state ?? "idle";
    const reached = REACHED[state] ?? -1;
    const steps = el("ol", "stages");
    STAGES.forEach((name, i) => {
      const cls = i < reached ? "past" : i === reached && (state === "waiting" || state === "asking") ? "now" : i === reached && (state === "declined" || state === "error") ? "stopped" : "";
      steps.append(el("li", cls, [el("span", "stage-dot", cls === "past" ? [icon("check")] : cls === "stopped" ? [icon("cross")] : null), name, el("span", "sr-only", cls === "past" ? ", done" : cls === "now" ? ", in progress" : cls === "stopped" ? ", stopped" : "")]));
    });
    return el("li", `track ${state} desk-${d.slug}`, [el("h3", null, d.short), steps, el("p", "track-detail", s?.detail || (state === "waiting" ? "Waiting for your answer on the consent card." : "Not asked yet.")), state === "error" ? retryButton(d, "btn-ghost") : null]);
  });
  $("#progress").replaceChildren(...items);
}

/* ---------- Results: the student's own credit bridge ---------- */
function headline(paths, earned) {
  const short = (p) => deskFor(p.institution).short;
  const [a, b] = paths;
  if (!b) return `${short(a)} keeps ${a.credits_granted} of your ${earned} credits.`;
  if (a.credits_granted === b.credits_granted) return `${short(a)} and ${short(b)} both keep ${a.credits_granted} of your ${earned} credits.`;
  return `${short(a)} keeps the most: ${a.credits_granted} of your ${earned} credits.`;
}

function renderResults() {
  const box = $("#results-body");
  const has = page.results.size > 0;
  $("#courses").hidden = !has;
  if (!has) { view.bridgeKey = ""; if (!box.querySelector(".results-empty")) box.replaceChildren(emptyResults); return; }
  const comp = page.comparison();
  const earned = page.transcript.courses.reduce((s, c) => s + c.credits, 0);
  const rows = comp.pathways.map((p) => {
    const d = deskFor(p.institution);
    const v = page.verification(d.slug);
    const t = page.results.get(d.slug).totals;
    const text = { verified: page.recorded ? "Matched its published policy" : "Matches its published policy", mismatch: `Differs: ${v.differences.join("; ")}`, unverified: "Calculated from its published policy" }[v.state];
    return { name: d.name, slug: d.slug, kept: p.credits_granted, note: `${t.not_recognised_courses} not recognised, ${t.uncertain_courses} to review. Limit ${t.max_transfer_credits}.`, check: { state: v.state, text } };
  });
  // Redraw only when the result changes, so the animation does not replay on every update.
  const key = JSON.stringify([rows, [...page.status], page.recorded?.date]);
  if (key === view.bridgeKey) return;
  view.bridgeKey = key;
  const parts = [];
  if (page.recorded) parts.push(el("p", "recorded", [el("strong", null, `Recorded on ${page.recorded.date}.`), ` A real run on the live sites with a free AI model (${page.recorded.model}). It took about ${page.recorded.seconds} seconds. Nothing is being contacted now.`]));
  parts.push(el("h2", null, headline(comp.pathways, earned)), creditBridge({ earned, courses: page.transcript.courses.length, rows }));
  const not = page.selectedDesks().filter((d) => !page.results.has(d.slug) && page.status.get(d.slug));
  if (not.length) parts.push(el("ul", "not-asked", not.map((d) => el("li", null, [el("strong", null, d.name), ` ${page.status.get(d.slug).detail || "Waiting for your answer on the consent card."}`, page.status.get(d.slug).state === "error" ? retryButton(d, "btn-quiet") : null]))));
  parts.push(el("p", "preliminary", "Preliminary assessments under each university's published policy. Only the registrar makes the official decision."));
  if (page.recorded) parts.push(button("btn btn-accent", "Run it live with the sample", () => { page.clearRun(); page.changed(); go("#start"); }));
  box.replaceChildren(...parts);
}

/* ---------- Course decisions ---------- */
const isLimit = (o) => o.outcome === "not_recognised" && /credit limit/.test(o.reason);
const verdict = (o) => (o.outcome === "direct" ? `Counts as ${o.equivalent}` : isLimit(o) ? "Over the credit limit" : LABEL[o.outcome]);
const mark = (o) => el("span", `mark-dot ${o.outcome}`, [icon(MARK[o.outcome])]);

function renderCourses() {
  if (!page.results.size) return;
  const comp = page.comparison();
  const results = comp.pathways.map((p) => page.results.get(deskFor(p.institution).slug));
  const codes = comp.disagreements.map((d) => d.code);
  const outcome = (r, code) => r.outcomes.find((o) => o.code === code);
  if (!codes.includes(view.focus)) {
    // Start with a course where a rule, not the credit limit, makes the difference.
    view.focus = (page.recorded && codes.includes(page.recorded.advisor.code) && page.recorded.advisor.code)
      || codes.find((c) => results.some((r) => outcome(r, c).outcome === "direct") && results.some((r) => outcome(r, c).outcome === "not_recognised" && !isLimit(outcome(r, c)))) || codes[0] || null;
  }
  const parts = [];

  if (view.focus) {
    parts.push(el("div", "section-head", [el("h2", null, `They disagree on ${plural(codes.length, "course")}`), el("p", null, "Choose a course to compare the answers and the exact rule behind each one.")]));
    const chips = el("div", "chips"); chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Courses with different answers");
    for (const c of codes) {
      const b = button("chip mono", c, () => { view.focus = c; renderCourses(); $(`.chip[data-code="${c}"]`).focus({ preventScroll: true }); });
      b.dataset.code = c; b.setAttribute("aria-pressed", String(c === view.focus)); chips.append(b);
    }
    const course = page.transcript.courses.find((c) => c.code === view.focus);
    const compare = el("div", "versus"); compare.style.setProperty("--n", results.length);
    for (const r of results) {
      const o = outcome(r, view.focus);
      compare.append(el("article", `side desk-${deskFor(r.institution.name).slug}`, [
        el("p", "side-name", r.institution.name),
        el("p", `side-verdict ${o.outcome}`, [mark(o), verdict(o)]),
        o.outcome === "direct" ? null : el("p", null, o.reason),
        ...(o.evidence || []).map((ev) => el("blockquote", null, [el("p", null, ev.text ?? "Clause text not published."), el("cite", "mono", `Clause ${ev.id}`)])),
      ]));
    }
    const foot = el("div", "spot-foot");
    if (page.recorded?.advisor.code === view.focus) foot.append(el("div", "said", [el("p", "said-who", "From the advisor's answer in the recorded run"), el("p", null, page.recorded.advisor.answer)]));
    const code = view.focus;
    foot.append(button("btn btn-ghost", "Ask the advisor to explain this", () => askAdvisor(`Why do the institutions disagree about ${code}? Use get_comparison and quote the clauses.`)));
    parts.push(chips, el("div", "spotlight", [el("div", "spot-head", [el("p", "spot-code", course.code), el("p", null, [el("strong", null, course.title || course.code), el("br"), el("span", "muted", `Grade ${course.grade}, ${course.credits} credits`)])]), compare, foot]));
  } else if (results.length > 1) {
    parts.push(el("div", "section-head", [el("h2", null, "They agree on every course"), el("p", null, "Each course gets the same kind of answer from every university you asked.")]));
  }

  const only = view.onlyDisagreements && codes.length > 0;
  const filter = el("div", "filter"); filter.setAttribute("role", "group"); filter.setAttribute("aria-label", "Courses to show");
  if (codes.length) for (const [text, val] of [[`Disagreements (${codes.length})`, true], [`All courses (${page.transcript.courses.length})`, false]]) {
    const b = button("seg", text, () => { view.onlyDisagreements = val; renderCourses(); [...document.querySelectorAll(".seg")][val ? 0 : 1].focus({ preventScroll: true }); });
    b.setAttribute("aria-pressed", String(only === val)); filter.append(b);
  }
  parts.push(el("div", "table-head", [el(view.focus ? "h3" : "h2", null, "Every decision, with its rule"), filter]));
  const table = el("table", "matrix");
  const hr = el("tr"); const h0 = el("th", null, "Course"); h0.scope = "col"; hr.append(h0);
  for (const r of results) { const th = el("th", null, deskFor(r.institution.name).short); th.scope = "col"; hr.append(th); }
  table.append(el("thead"), el("tbody")); table.tHead.append(hr);
  for (const c of page.transcript.courses.filter((x) => !only || codes.includes(x.code))) {
    const th = el("th", null, [el("span", "mono", c.code), el("span", "row-title", titleOf(c.code)), el("span", "row-grade", `Grade ${c.grade}`)]); th.scope = "row";
    const tr = el("tr", null, [th]);
    for (const r of results) {
      const o = outcome(r, c.code);
      const b = button("cell-btn", null, () => showEvidence(c, r, o));
      b.append(mark(o), el("span", null, [el("span", "cell-main", o.outcome === "direct" ? o.equivalent : verdict(o)), " ", el("span", "clause", o.clauses.join(", ")), el("span", "sr-only", ` ${c.code} at ${r.institution.name}, show evidence`)]));
      tr.append(el("td", null, [b]));
    }
    table.tBodies[0].append(tr);
  }
  const scroll = el("div", "table-scroll", [table]); scroll.tabIndex = 0; scroll.setAttribute("role", "region"); scroll.setAttribute("aria-label", "Decisions by course");
  parts.push(scroll);
  $("#courses-body").replaceChildren(...parts);
}

function showEvidence(course, r, o) {
  const d = deskFor(r.institution.name);
  const doc = el("div", `policy-page desk-${d.slug}`, [
    el("p", "policy-of", [el("strong", null, r.institution.name), el("br"), `Published transfer policy, version ${r.policy_version}`]),
    el("p", "policy-course", [el("span", "mono", course.code), ` ${course.title}, grade ${course.grade}`]),
    el("p", `side-verdict ${o.outcome}`, [mark(o), verdict(o)]),
    o.outcome === "direct" ? null : el("p", null, o.reason),
  ]);
  for (const ev of o.evidence || []) {
    const link = el("a", null, "Read it on the university's site"); link.href = `${d.origin}/#clause-${ev.id}`; link.target = "_blank"; link.rel = "noopener";
    doc.append(el("blockquote", null, [el("p", null, ev.text ?? "Clause text not published."), el("cite", null, [el("span", "mono", `Clause ${ev.id}`), link])]));
  }
  doc.append(el("p", "muted small", page.recorded ? "From the recorded run. Preliminary, not an official decision." : "Taken from the university's published policy.json and recalculated in this browser. Preliminary, not an official decision."));
  $("#evidence-body").replaceChildren(doc);
  $("#evidence").showModal();
}
$("#evidence").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

function openSettings() {
  const s = $("#agent-app .ns-settings");
  if (!s) return;
  s.open = true; s.scrollIntoView({ block: "center" });
}

function askAdvisor(text) {
  const input = $("#ns-input");
  if (!input) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  $("#agent-app").scrollIntoView({ block: "center" });
  input.focus({ preventScroll: true });
}

/* ---------- Start ---------- */
const emptyResults = $("#results-body .results-empty");
function render() { renderTranscript(); renderDesks(); renderShare(); renderProgress(); renderResults(); renderCourses(); }
page.onChange(render);
render();
$("#hero-bridge").append(creditBridge(EXAMPLE));

const say = (text) => $("#compare-hint").replaceChildren(text);
const sample = async () => { await page.loadSample(); say(""); };
const recorded = async () => { view.focus = null; await page.loadRecorded(RECORDED); go("#results"); };
const startSample = async () => { await sample(); go("#start"); };
const onClick = (id, run) => $(id).addEventListener("click", (e) => { e.preventDefault(); run(); });
onClick("#load-sample", sample);
onClick("#hero-sample", startSample);
onClick("#hero-recorded", recorded);
// These are links, so a click made before this script loaded is kept in the address. Run it now.
const early = { "#sample": startSample, "#recorded": recorded }[location.hash];
if (early) { history.replaceState(null, "", location.pathname + location.search); early(); }
$("#empty-recorded").addEventListener("click", recorded);

async function readFile(file) {
  const err = $("#upload-error"); err.hidden = true;
  if (!file) return;
  const fail = (msg) => { err.textContent = msg; err.hidden = false; };
  if (file.size > 200 * 1024) return fail("The file is too large (max 200 KB).");
  const text = await file.text();
  let data;
  if (/\.csv$/i.test(file.name)) { const p = Planner.parseCsv(text); if (!p.ok) return fail(p.reason); data = p.data; }
  else { try { data = JSON.parse(text); } catch { return fail("The JSON file could not be read."); } }
  const r = page.setTranscript(data); if (!r.ok) fail(r.reason);
}
$("#upload").addEventListener("change", async (e) => { await readFile(e.target.files[0]); e.target.value = ""; });
const drop = $("#transcript");
for (const t of ["dragenter", "dragover"]) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); });
for (const t of ["dragleave", "drop"]) drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); });
drop.addEventListener("drop", (e) => readFile(e.dataTransfer.files[0]));

/** Ask these universities through the runtime, each with its own permission card. */
async function ask(desks) {
  if (!App.ask) return say("The assistant is still loading, or could not load. Reload the page and try again.");
  if (App.needsKey?.()) {
    say("First connect an AI model: a free one works. ");
    $("#compare-hint").append(button("link-btn", "Open AI model settings", openSettings));
    return;
  }
  view.running += 1;
  for (const d of desks) page.status.set(d.slug, { state: "waiting", detail: "" });
  page.changed();
  say("Answer the permission cards below. Each university's own agent then runs in this browser.");
  go("#assistant");
  try {
    await App.ask(desks, page.requestText());
    say("Done. Ask the advisor to explain any result.");
  } catch (e) {
    say(`Something went wrong: ${e.message}`);
  } finally {
    view.running -= 1;
    renderShare();
    // While another university is still being asked, stay with its card.
    if (!view.running && page.results.size) go("#results");
  }
}
$("#compare").addEventListener("click", () => {
  if (App.ask && !App.needsKey?.()) page.clearRun();
  ask(page.selectedDesks());
});

// Mark the section being read in the navigation.
const links = [...document.querySelectorAll(".site-header nav a")];
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) for (const a of links) {
    if (a.hash === `#${e.target.id}`) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  }
}, { rootMargin: "-45% 0px -50% 0px" });
for (const a of links) seen.observe($(a.hash));
