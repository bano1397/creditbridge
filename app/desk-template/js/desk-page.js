// The desk's own page: renders the published policy and runs the same assessment the
// agents use. Everything is rendered with textContent, never as HTML.
import { DeskCore } from "./desk-core.js";

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

const LABEL = { direct: "Direct equivalent", elective: "Elective credit", not_recognised: "Not recognised", uncertain: "Needs registrar review", none: "Not transferable" };

async function render() {
  const p = await DeskCore.policy();
  const s = await DeskCore.summary();
  document.querySelector("#network-url").textContent = new URL(`./${document.querySelector("#network-url").textContent}`, location.href).href;
  const cards = document.querySelector("#rule-cards");
  cards.replaceChildren(
    card("Minimum grade", s.rules.minimum_grade, p.rules.clause_min_grade),
    card("Pass/fail grades", s.rules.pass_fail_accepted ? "Accepted" : "Not accepted", p.rules.clause_pass_fail),
    card("Transfer credit limit", `${s.rules.maximum_transfer_credits} credits`, p.rules.clause_cap),
  );
  const list = document.querySelector("#clauses");
  list.replaceChildren(...p.clauses.map((c) => { const li = el("li"); li.id = `clause-${c.id}`; li.append(el("span", "clause-id", c.id), el("span", null, ` ${c.text}`)); return li; }));
  const body = document.querySelector("#art-table tbody");
  body.replaceChildren(...Object.entries(p.articulation.WMC || {}).map(([code, e]) => {
    const tr = el("tr");
    tr.append(el("td", null, `${code} · ${e.title}`), el("td", null, String(e.credits)), el("td", `tag tag-${e.type}`, e.type === "direct" ? e.equivalent : LABEL[e.type === "none" ? "none" : e.type]), el("td", "mono", e.clause));
    return tr;
  }));
}

function card(title, value, clause) {
  const c = el("div", "rule-card");
  c.append(el("p", "rule-title", title), el("p", "rule-value", value), el("p", "mono muted", `Clause ${clause}`));
  return c;
}

async function check(event) {
  event.preventDefault();
  const out = document.querySelector("#check-result");
  const r = await DeskCore.assess(document.querySelector("#check-input").value);
  if (!r.ok) { out.replaceChildren(el("p", "error", r.reason)); return; }
  const table = el("table");
  const head = el("tr");
  for (const h of ["Course", "Grade", "Outcome", "Credits", "Clause", "Reason"]) head.append(el("th", null, h));
  table.append(el("thead"), el("tbody"));
  table.tHead.append(head);
  for (const c of r.courses) {
    const tr = el("tr");
    tr.append(el("td", "mono", c.code), el("td", null, c.grade), el("td", `tag tag-${c.outcome}`, c.equivalent && c.outcome === "direct" ? c.equivalent : LABEL[c.outcome]), el("td", null, String(c.credits_granted)), el("td", "mono", c.clause), el("td", null, c.reason));
    table.tBodies[0].append(tr);
  }
  const wrap = el("div", "table-scroll");
  wrap.append(table);
  out.replaceChildren(el("p", "result-total", `${r.totals.credits_granted} credits would be granted of ${r.courses.length} courses assessed. Preliminary, not an official decision.`), wrap);
  if (r.not_understood.length) out.append(el("p", "error", `Not understood: ${r.not_understood.join(", ")}`));
}

document.querySelector("#check-form").addEventListener("submit", check);
render().catch((e) => {
  document.querySelector("#rule-cards").replaceChildren(el("p", "error", `Could not load the published policy: ${e.message}`));
});
