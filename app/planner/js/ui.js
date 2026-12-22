// Renders the planner page from App.page state. Text only: nothing is ever inserted as HTML.
import { App, Planner } from "./planner.js";
import { DESKS } from "./desks.js";
import { creditBridge } from "./bridge.js";
import { EXAMPLE } from "./example.js";

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = String(text); return n; };
const LABEL = { direct: "Direct", elective: "Elective", not_recognised: "Not recognised", uncertain: "Needs review" };
const page = App.page;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function renderTranscript() {
  const box = $("#transcript");
  const t = page.transcript;
  if (!t) return;
  const total = t.courses.reduce((s, c) => s + c.credits, 0);
  const head = el("p");
  head.append(el("strong", null, `${t.courses.length} courses · ${total} credits · from ${t.source}`), " ");
  if (t.demo) head.append(el("span", "badge", "Demonstration data"));
  const table = el("table");
  const tr = el("tr");
  for (const h of ["Code", "Course", "Credits", "Grade", "Term"]) { const th = el("th", null, h); th.scope = "col"; tr.append(th); }
  table.append(el("thead"), el("tbody")); table.tHead.append(tr);
  for (const c of t.courses) {
    const r = el("tr");
    r.append(el("td", "mono", c.code), el("td", null, c.title), el("td", null, c.credits), el("td", null, c.grade), el("td", "muted", c.term));
    table.tBodies[0].append(r);
  }
  const scroll = el("div", "table-scroll"); scroll.append(table);
  const privacy = el("p", "muted", "This transcript stays in this browser tab. Your name and student ID are never shared.");
  box.replaceChildren(head, privacy, scroll);
}

function renderDesks() {
  const box = $("#desk-cards");
  if (box.childElementCount) { for (const i of box.querySelectorAll("input")) i.checked = page.selected.has(i.value); return; }
  for (const d of DESKS) {
    const label = el("label", "desk-card"); label.style.setProperty("--desk", d.color);
    const input = el("input"); input.type = "checkbox"; input.value = d.slug; input.checked = page.selected.has(d.slug);
    input.addEventListener("change", () => page.setSelected([...box.querySelectorAll("input:checked")].map((i) => i.value)));
    const link = el("a", null, "Visit its transfer desk"); link.href = d.origin + "/"; link.target = "_blank"; link.rel = "noopener";
    label.append(input, el("span", "name", d.name), el("span", "host", `${new URL(d.origin).host} · fictional`), link);
    box.append(label);
  }
}

function renderShare() {
  const req = page.requestText();
  $("#share-preview").textContent = req ?? "Load a transcript first.";
  const n = page.selected.size;
  $("#compare").disabled = !req || n === 0;
  $("#compare").textContent = n ? `Ask ${n} institution${n > 1 ? "s" : ""}` : "Select an institution";
}

function renderResults() {
  const box = $("#results-body");
  if (page.status.size === 0) return;
  const parts = [];
  const list = el("ul", "status-list");
  for (const d of page.selectedDesks()) {
    const s = page.status.get(d.slug) || { state: "waiting", detail: "Waiting for your answer on the consent card…" };
    const li = el("li"); li.append(el("span", `dot ${s.state}`), el("strong", null, d.name), el("span", "muted", s.detail));
    list.append(li);
  }
  parts.push(list);
  const done = [...page.results.entries()];
  if (done.length) {
    parts.push(el("p", "muted", "Preliminary assessments under each institution's published policy. Only each registrar makes the official decision."));
    const cards = el("div", "summary-cards");
    for (const [slug, r] of done) {
      const d = DESKS.find((x) => x.slug === slug);
      const v = page.verification(slug);
      const c = el("div", "summary-card"); c.style.setProperty("--desk", d.color);
      c.append(el("p", "muted", r.institution.name), el("p", "big", `${r.totals.credits_granted} credits`),
        el("p", null, `${r.totals.not_recognised_courses} not recognised · ${r.totals.uncertain_courses} need review · limit ${r.totals.max_transfer_credits}`));
      const vt = { verified: "✓ Desk's answer matches its published policy", mismatch: `⚠ ${v.differences.join("; ")}`, unverified: "Checked against the published policy (no desk totals received)" }[v.state];
      c.append(el("p", `verify ${v.state}`, vt));
      cards.append(c);
    }
    parts.push(cards);
    const comp = page.comparison();
    if (comp.pathways.length > 1) {
      parts.push(el("h3", null, "Which institution keeps the most credit"));
      const ol = el("ol", "pathways");
      for (const p of comp.pathways) {
        const li = el("li", p.rank === 1 ? "best" : "");
        li.append(el("strong", null, p.institution), el("span", null, ` ${p.credits_granted} credits`),
          el("span", "muted", p.to_review.length ? ` · ask the registrar about ${p.to_review.join(", ")}` : " · nothing left to review"));
        ol.append(li);
      }
      parts.push(ol);
    }
    if (comp.disagreements.length) {
      parts.push(el("h3", null, `Where they disagree (${comp.disagreements.length} courses)`));
      const dl = el("div", "disagreements");
      for (const d of comp.disagreements) {
        const det = el("details"); det.append(el("summary", "mono", d.code));
        const ul = el("ul"); for (const v of d.views) ul.append(el("li", null, v)); det.append(ul);
        const ask = el("button", "link-btn", "Ask the advisor to explain this");
        ask.type = "button";
        ask.addEventListener("click", () => askAdvisor(`Why do the institutions disagree about ${d.code}? Use get_comparison and quote the clauses.`));
        det.append(ask); dl.append(det);
      }
      parts.push(dl);
    }
    parts.push(el("h3", null, "Course by course"));
    const table = el("table", "matrix");
    const hr = el("tr"); hr.append(el("th", null, "Course"));
    for (const [, r] of done) { const th = el("th", null, r.institution.name); th.scope = "col"; hr.append(th); }
    table.append(el("thead"), el("tbody")); table.tHead.append(hr);
    const disagree = new Set(comp.disagreements.map((d) => d.code));
    for (const c of page.transcript.courses) {
      const tr = el("tr", disagree.has(c.code) ? "disagree" : "");
      const th = el("th", "mono", `${c.code} (${c.grade})`); th.scope = "row"; tr.append(th);
      for (const [, r] of done) {
        const o = r.outcomes.find((x) => x.code === c.code);
        const td = el("td", `cell ${o.outcome}`);
        const btn = el("button", "cell-btn", o.outcome === "direct" ? o.equivalent : LABEL[o.outcome]);
        btn.type = "button";
        btn.setAttribute("aria-label", `${c.code} at ${r.institution.name}: ${LABEL[o.outcome] ?? o.outcome}. Show evidence`);
        btn.append(el("span", "clause", o.clauses.join(" ")));
        btn.addEventListener("click", () => showEvidence(c, r, o));
        td.append(btn); tr.append(td);
      }
      table.tBodies[0].append(tr);
    }
    const scroll = el("div", "table-scroll"); scroll.append(table); parts.push(scroll);
  }
  box.replaceChildren(...parts);
}

function showEvidence(course, r, o) {
  const dlg = $("#evidence");
  const body = el("div");
  body.append(el("p", "muted", r.institution.name), el("h3", "mono", `${course.code} · grade ${course.grade}`),
    el("p", `cell ${o.outcome} pill`, o.outcome === "direct" ? `Counts as ${o.equivalent}` : LABEL[o.outcome]),
    el("p", null, o.reason));
  for (const ev of o.evidence || []) {
    const q = el("blockquote"); q.append(el("strong", "mono", ev.id), el("span", null, ` ${ev.text ?? "Clause text not published."}`)); body.append(q);
  }
  body.append(el("p", "muted small", "Taken from the institution's published policy.json and recomputed in this browser. Preliminary, not an official decision."));
  $("#evidence-body").replaceChildren(body);
  dlg.showModal();
}

function askAdvisor(text) {
  const input = document.querySelector("#ns-input");
  if (!input) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  document.querySelector("#assistant").scrollIntoView({ behavior: "smooth", block: "start" });
  input.focus();
}

function render() { renderTranscript(); renderDesks(); renderShare(); renderResults(); }
page.onChange(render);
render();

$("#hero-bridge").append(creditBridge(EXAMPLE));
$("#hero-sample").addEventListener("click", async () => {
  await page.loadSample();
  document.querySelector("#start").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
});
$("#load-sample").addEventListener("click", () => page.loadSample());
$("#upload").addEventListener("change", async (e) => {
  const err = $("#upload-error"); err.hidden = true;
  const file = e.target.files[0]; if (!file) return;
  const fail = (msg) => { err.textContent = msg; err.hidden = false; };
  if (file.size > 200 * 1024) return fail("The file is too large (max 200 KB).");
  const text = await file.text();
  let data;
  if (/\.csv$/i.test(file.name)) { const p = Planner.parseCsv(text); if (!p.ok) return fail(p.reason); data = p.data; }
  else { try { data = JSON.parse(text); } catch { return fail("The JSON file could not be read."); } }
  const r = page.setTranscript(data); if (!r.ok) fail(r.reason);
});
$("#compare").addEventListener("click", async () => {
  const hint = $("#compare-hint");
  if (!App.ask) { hint.textContent = "Set up an AI model in the advisor section below first (a free model works)."; return; }
  const desks = page.selectedDesks();
  for (const d of desks) page.status.set(d.slug, { state: "waiting", detail: "Waiting for your answer on the consent card…" });
  page.results.clear(); page.reported.clear(); page.sentRequests.clear(); page.changed();
  $("#compare").disabled = true;
  hint.textContent = "Answer the consent cards in the advisor panel. Each institution's own agent then runs in this browser.";
  document.querySelector("#assistant").scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    await App.ask(desks, page.requestText());
    hint.textContent = "Done. Ask the advisor to explain any result.";
    document.querySelector("#results").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (e) {
    hint.textContent = `Something went wrong: ${e.message}`;
  } finally {
    renderShare();
  }
});
