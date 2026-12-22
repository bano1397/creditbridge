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
  document.querySelector("#policy-version").textContent = `Version ${p.version}, effective ${new Date(`${p.effective}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.`;
  const body = document.querySelector("#art-table tbody");
  body.replaceChildren(...Object.entries(p.articulation.WMC || {}).map(([code, e]) => {
    const tr = el("tr");
    tr.append(el("td", null, `${code} · ${e.title}`), el("td", null, String(e.credits)), el("td", `tag tag-${e.type}`, e.type === "direct" ? e.equivalent : LABEL[e.type === "none" ? "none" : e.type]), el("td", "mono", e.clause));
    return tr;
  }));
  // A link such as /#clause-ALD-3.4 arrives before the clauses exist, so follow it now.
  if (location.hash.startsWith("#clause-")) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    target?.classList.add("linked");
    target?.scrollIntoView({ block: "center" });
  }
  await assess(); // show the example's result: the same engine run as pressing the button
}

function card(title, value, clause) {
  const c = el("div", "rule-card");
  c.append(el("dt", "rule-title", title), el("dd", "rule-value", value), el("dd", "rule-clause mono", `Clause ${clause}`));
  return c;
}

function check(event) {
  event.preventDefault();
  return assess();
}

async function assess() {
  const out = document.querySelector("#check-result");
  const typed = document.querySelector("#check-input").value.trim();
  // People may type only "CS110 A, PHYS101 B". Agents always send the full sentence.
  const r = await DeskCore.assess(!typed || /\bfrom\b/i.test(typed) ? typed : `Assess transfer from WMC: ${typed}`);
  if (!r.ok) { out.replaceChildren(el("p", "error", r.reason)); return; }
  const total = el("p", "result-total");
  total.append(el("strong", null, String(r.totals.credits_granted)), ` ${r.totals.credits_granted === 1 ? "credit" : "credits"} from ${r.courses.length} ${r.courses.length === 1 ? "course" : "courses"}`);
  const list = el("ul", "result-list");
  for (const c of r.courses) {
    const li = el("li");
    const head = el("p", "result-head");
    head.append(el("span", "mono", `${c.code} ${c.grade}`), el("span", `tag tag-${c.outcome}`, c.equivalent && c.outcome === "direct" ? `Counts as ${c.equivalent}` : LABEL[c.outcome]), el("span", "result-credits", `${c.credits_granted} cr`));
    li.append(head);
    if (c.outcome !== "direct") li.append(el("p", "muted small", c.reason));
    li.append(el("p", "mono small muted", `Clause ${c.clause}`));
    list.append(li);
  }
  out.replaceChildren(total, list, el("p", "muted small", "Preliminary, not an official decision."));
  if (r.not_understood.length) out.append(el("p", "error", `Not understood: ${r.not_understood.join(", ")}`));
}

document.querySelector("#check-form").addEventListener("submit", check);
render().catch((e) => {
  document.querySelector("#rule-cards").replaceChildren(el("p", "error", `Could not load the published policy: ${e.message}`));
});
