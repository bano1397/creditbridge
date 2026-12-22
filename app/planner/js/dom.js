// Small helpers for building the page. Text is always set as text, never as HTML.
export const $ = (s) => document.querySelector(s);

/** el("p", "muted", "text") or el("p", "muted", [child, "text"]) */
export function el(tag, cls, content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (Array.isArray(content)) n.append(...content.filter((c) => c !== null && c !== undefined));
  else if (content !== undefined && content !== null) n.textContent = String(content);
  return n;
}

export function button(cls, text, onClick) {
  const b = el("button", cls, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

const PATHS = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M7 7l10 10M17 7L7 17",
  help: "M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 2.2M12 17.5v.1",
  plus: "M12 6v12M6 12h12",
  alert: "M12 7v6M12 16.5v.1",
};

export function icon(name) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.classList.add("icon");
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", PATHS[name]); svg.append(p);
  return svg;
}
