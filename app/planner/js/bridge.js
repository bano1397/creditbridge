// The credit bridge: how many of the credits earned each institution keeps.
// Used by the first screen (calculated example) and the results. Text only, never HTML strings.
import { el, icon } from "./dom.js";

const NS = "http://www.w3.org/2000/svg";

const ROW = 100;   // height of one institution's row, in drawing units
const FULL = 72;   // height that stands for every credit earned

/**
 * @param {{earned: number, courses: number, rows: {name: string, slug: string, kept: number, note: string, check?: {state: string, text: string}}[]}} data
 * @returns {HTMLElement}
 */
export function creditBridge({ earned, courses, rows }) {
  const root = el("div", "bridge");
  root.style.setProperty("--rows", rows.length);
  const from = el("div", "bridge-from");
  from.append(el("p", "bridge-num", earned), el("p", "bridge-label", "credits earned"), el("p", "bridge-note", `${courses} courses`));
  const start = el("div", "bridge-start");
  start.style.height = `${FULL / rows.length}%`;
  start.setAttribute("aria-hidden", "true");

  const height = ROW * rows.length;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 100 ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("bridge-flow");
  const left = (height - FULL) / 2;
  const list = el("ul", "bridge-to");
  // Widest first, so a thinner ribbon stays visible on top of a wider one.
  const share = (kept) => (earned > 0 ? Math.min(1, kept / earned) : 0) * FULL;
  rows.map((r, i) => ({ r, i })).sort((a, b) => b.r.kept - a.r.kept).forEach(({ r, i }) => {
    const h = share(r.kept), top = i * ROW + (ROW - FULL) / 2;
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", `M0 ${left} C50 ${left} 50 ${top} 100 ${top} L100 ${top + h} C50 ${top + h} 50 ${left + h} 0 ${left + h} Z`);
    p.setAttribute("class", `ribbon desk-${r.slug}`);
    svg.append(p);
  });
  for (const r of rows) {
    const li = el("li", `bridge-row desk-${r.slug}`);
    const bar = el("div", "bridge-bar"); bar.setAttribute("aria-hidden", "true");
    const fill = el("div", "bridge-fill"); fill.style.height = `${(share(r.kept) / FULL) * 100}%`; bar.append(fill);
    const text = el("div", "bridge-text");
    const num = el("p", "bridge-num", r.kept); num.append(el("span", "bridge-of", ` of ${earned}`));
    text.append(el("p", "bridge-label", r.name), num, el("p", "bridge-note", r.note));
    if (r.check) text.append(el("p", `check ${r.check.state}`, [icon(r.check.state === "mismatch" ? "alert" : "check"), r.check.text]));
    li.append(bar, text); list.append(li);
  }
  root.append(from, start, svg, list);
  return root;
}
