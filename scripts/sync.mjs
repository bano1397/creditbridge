// Generates the deployable sites in dist/ from app/ sources.
//   node scripts/sync.mjs [--env local|prod]
// dist/planner                 from app/planner
// dist/desks/<slug>            from app/desk-template + data/<slug>-policy.json
// Every site gets the official runtime (vendor/agentify-website/runtime, unchanged),
// the transfer engine and the shared stylesheet.
import { cp, mkdir, readFile, readdir, rm, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = process.argv.includes("--env") ? process.argv[process.argv.indexOf("--env") + 1] : "local";
if (!["local", "prod"].includes(env)) throw new Error("--env must be local or prod");
const config = JSON.parse(await readFile(path.join(ROOT, "data/desks.json"), "utf8"));
const origin = (site) => (env === "prod" ? site.prod : site.local);
for (const d of [...config.desks, config.planner]) {
  if (!origin(d)) throw new Error(`No ${env} origin for ${d.slug || "planner"} in data/desks.json`);
}
const DIST = path.join(ROOT, "dist");
const RUNTIME = path.join(ROOT, "vendor/agentify-website/runtime");
const ENGINE = path.join(ROOT, "packages/transfer-engine/engine.js");
const BASE_CSS = await readFile(path.join(ROOT, "app/shared/base.css"), "utf8");
const FONTS = path.join(ROOT, "app/shared/fonts");
const TEXT = /\.(html|js|mjs|json|hocon|css|svg|txt|md)$|_headers$/;

async function copyTemplated(src, dest, vars) {
  for (const entry of await readdir(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await mkdir(to, { recursive: true });
      await copyTemplated(from, to, vars);
    } else if (TEXT.test(entry.name)) {
      let text = await readFile(from, "utf8");
      for (const [k, v] of Object.entries(vars)) text = text.split(`__${k}__`).join(v);
      const left = text.match(/__[A-Z_]{3,}__/);
      if (left && !entry.name.endsWith(".js")) throw new Error(`${from}: unreplaced placeholder ${left[0]}`);
      await writeFile(to, text);
    } else {
      await cp(from, to);
    }
  }
}

/**
 * A desk's bridge page loads its scripts one after another, and the runtime opens that page
 * twice per question with a 10-second limit. These headers make the browser fetch the scripts
 * together and reuse them for 10 minutes. policy.json is not listed, so rules are always current.
 */
const BRIDGE_SCRIPTS = ["/runtime/action-bridge.js", "/runtime/action-transport.js", "/runtime/actions.js", "/runtime/form-actions.js", "/runtime/discovered-actions.js", "/runtime/trusted-types.js", "/runtime/web-crypto.js", "/bridge/bridge-actions.js", "/site-actions.js", "/js/desk-core.js", "/js/engine.js"];
function bridgeHeaders() {
  const keep = "  Cache-Control: public, max-age=600";
  const link = `  Link: ${BRIDGE_SCRIPTS.map((s) => `<${s}>; rel=modulepreload`).join(", ")}`;
  return ["/bridge/action-bridge.html", keep, link, "", "/bridge/action-bridge", keep, link, "", ...BRIDGE_SCRIPTS.flatMap((s) => [s, keep, ""])];
}

async function headers(dir, network, { bridge = false } = {}) {
  const cors = ["/agent-manifest.json", `/${network}.network.json`, "/links.json", "/agent-mcp.json", "/policy.json", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json", "/data/*"];
  const lines = [];
  for (const p of cors) lines.push(p, "  Access-Control-Allow-Origin: *", "");
  lines.push("/runtime/sandbox-worker.js", "  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'", "");
  lines.push("/*", "  X-Content-Type-Options: nosniff", "  Referrer-Policy: strict-origin-when-cross-origin", "");
  if (bridge) {
    for (const f of BRIDGE_SCRIPTS) await stat(path.join(dir, f)); // stops the build if a listed script is missing
    lines.push(...bridgeHeaders());
  }
  await writeFile(path.join(dir, "_headers"), lines.join("\n"));
}

/** The first screen's figures: calculated here by the real engine, never typed in. */
async function example() {
  const { evaluate, buildRequest, parseRequest } = await import(pathToFileURL(ENGINE));
  const t = JSON.parse(await readFile(path.join(ROOT, "data/demo-transcript.json"), "utf8"));
  const { courses } = parseRequest(buildRequest(config.source.id, t.courses));
  const rows = [];
  for (const d of config.desks) {
    const policy = JSON.parse(await readFile(path.join(ROOT, `data/${d.slug}-policy.json`), "utf8"));
    const { totals } = evaluate(policy, config.source.id, courses);
    rows.push({ name: d.short, slug: d.slug, kept: totals.credits_granted, note: `${totals.not_recognised_courses} not recognised, ${totals.uncertain_courses} to review` });
  }
  rows.sort((a, b) => b.kept - a.kept);
  return { earned: t.courses.reduce((s, c) => s + c.credits, 0), courses: t.courses.length, rows };
}

/** The recorded run: real facts from data/recorded-run.json, with outcomes from the engine. */
async function recordedRun() {
  const { evaluate } = await import(pathToFileURL(ENGINE));
  const rec = JSON.parse(await readFile(path.join(ROOT, "data/recorded-run.json"), "utf8"));
  const t = JSON.parse(await readFile(path.join(ROOT, "data/demo-transcript.json"), "utf8"));
  const results = {};
  for (const [slug, credits] of Object.entries(rec.allowed)) {
    const policy = JSON.parse(await readFile(path.join(ROOT, `data/${slug}-policy.json`), "utf8"));
    results[slug] = evaluate(policy, config.source.id, t.courses.map((c) => ({ code: c.code, grade: c.grade })));
    const now = results[slug].totals.credits_granted;
    if (now !== credits) throw new Error(`The recorded run has ${credits} credits for ${slug}, but the engine now gives ${now}. Record a new run.`);
  }
  return { date: rec.date, model: rec.model, seconds: rec.seconds, declined: rec.declined, advisor: rec.advisor, results };
}

await rm(DIST, { recursive: true, force: true });
await mkdir(path.join(DIST, "desks"), { recursive: true });

// Desks
for (const d of config.desks) {
  const network = `${d.slug}_transfer_desk`;
  const dir = path.join(DIST, "desks", d.slug);
  await mkdir(dir, { recursive: true });
  const vars = { NAME: d.name, SHORT: d.short, NETWORK: network, FRONT: `${d.slug}_registrar`, COLOR: d.color, ACCENT: d.accent, INITIAL: d.short[0], SLUG: d.slug, TAGLINE: d.tagline };
  await copyTemplated(path.join(ROOT, "app/desk-template"), dir, vars);
  await cp(path.join(dir, "desk.hocon"), path.join(dir, `${network}.hocon`));
  await rm(path.join(dir, "desk.hocon"));
  const deskCss = await readFile(path.join(dir, "desk.css"), "utf8");
  await writeFile(path.join(dir, "styles.css"), `${BASE_CSS}\n${deskCss}`);
  await rm(path.join(dir, "desk.css"));
  let assistantCss = await readFile(path.join(dir, "assistant.css"), "utf8");
  assistantCss = assistantCss.replaceAll("#2563eb", d.color);
  await writeFile(path.join(dir, "assistant.css"), assistantCss);
  await cp(RUNTIME, path.join(dir, "runtime"), { recursive: true });
  await cp(FONTS, path.join(dir, "fonts"), { recursive: true });
  await cp(ENGINE, path.join(dir, "js/engine.js"));
  await cp(path.join(ROOT, `data/${d.slug}-policy.json`), path.join(dir, "policy.json"));
  await headers(dir, network, { bridge: true });
}

// Planner
{
  const dir = path.join(DIST, "planner");
  await mkdir(dir, { recursive: true });
  const deskList = config.desks.map((d) => ({ slug: d.slug, id: d.id, name: d.name, short: d.short, color: d.color, origin: origin(d), network: `${d.slug}_transfer_desk`, url: `${origin(d)}/${d.slug}_transfer_desk` }));
  const vars = {
    ADVISOR_TOOLS: JSON.stringify(["transcript_analyst", ...deskList.map((d) => d.url)]),
    DESK_LABELS: deskList.map((d) => `"${d.url}": "${d.name} (fictional)"`).join(",\n        "),
    DESK_ORIGINS: JSON.stringify(deskList.map((d) => d.origin)),
    DESK_TOOLNAMES: deskList.map((d) => `${d.short}: ${d.network}`).join("; "),
  };
  await copyTemplated(path.join(ROOT, "app/planner"), dir, vars);
  await writeFile(path.join(dir, "js/desks.js"), `// Generated by scripts/sync.mjs (${env}).\nexport const DESKS = ${JSON.stringify(deskList, null, 2)};\nexport const SOURCE = ${JSON.stringify(config.source)};\n`);
  await writeFile(path.join(dir, "js/example.js"), `// Generated by scripts/sync.mjs: the transfer engine applied to the sample transcript.\nexport const EXAMPLE = ${JSON.stringify(await example(), null, 2)};\n`);
  await writeFile(path.join(dir, "js/recorded.js"), `// Generated by scripts/sync.mjs from data/recorded-run.json.\nexport const RECORDED = ${JSON.stringify(await recordedRun())};\n`);
  const plannerCss = await readFile(path.join(dir, "planner.css"), "utf8");
  await writeFile(path.join(dir, "styles.css"), `${BASE_CSS}\n${plannerCss}`);
  await rm(path.join(dir, "planner.css"));
  await cp(RUNTIME, path.join(dir, "runtime"), { recursive: true });
  await cp(FONTS, path.join(dir, "fonts"), { recursive: true });
  await cp(ENGINE, path.join(dir, "js/engine.js"));
  await mkdir(path.join(dir, "data"), { recursive: true });
  for (const f of ["demo-transcript.json", "westmere-catalog.json"]) await cp(path.join(ROOT, "data", f), path.join(dir, "data", f));
  await headers(dir, "creditbridge_planner");
}
console.log(`dist/ generated for ${env}`);
