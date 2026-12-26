// Minimal static server for local runs that applies the site's _headers file, the same
// file Cloudflare Pages uses in production, so local and live send the same headers.
// Logs one JSON line per request: path, status, Origin, whether an Authorization header
// or cookies were sent (never their values).
//   node scripts/static-server.mjs <dir> --host 127.0.0.1 --port 8080 [--log file]
import { createServer } from "node:http";
import { readFile, stat, appendFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const dir = path.resolve(args[0]);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const host = opt("--host", "127.0.0.1");
const port = Number(opt("--port", "8080"));
const log = opt("--log", null);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".txt": "text/plain; charset=utf-8" };

async function rules() {
  let text = "";
  try { text = await readFile(path.join(dir, "_headers"), "utf8"); } catch { return []; }
  const out = [];
  let cur = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), headers: {} }; out.push(cur); continue; }
    const i = line.indexOf(":");
    if (cur && i > 0) cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}
const matches = (pattern, p) => (pattern.endsWith("*") ? p.startsWith(pattern.slice(0, -1)) : pattern === p);

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(dir, p);
  let status = 200;
  const headers = {};
  for (const r of await rules()) if (matches(r.pattern, p)) Object.assign(headers, r.headers);
  try {
    if (!file.startsWith(dir + path.sep)) throw new Error("outside");
    if (!(await stat(file)).isFile()) throw new Error("dir");
    headers["Content-Type"] = TYPES[path.extname(file)] || "application/octet-stream";
    headers["Cache-Control"] ??= "no-store";
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : await readFile(file));
  } catch {
    status = 404;
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
  if (log) {
    await appendFile(log, JSON.stringify({ t: new Date().toISOString(), method: req.method, path: p, status, origin: req.headers.origin ?? null, authorization: Boolean(req.headers.authorization), cookies: (req.headers.cookie || "").split(";").map((c) => c.split("=")[0].trim()).filter(Boolean) }) + "\n");
  }
}).listen(port, host, () => console.log(`Serving ${path.relative(process.cwd(), dir)} at http://${host.includes(":") ? `[${host}]` : host}:${port}/`));
