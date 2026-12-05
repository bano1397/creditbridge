// Checks how faithfully a small local model (Ollama) writes each desk agent's answer from a real tool result.
// Free and offline: needs `ollama serve` with the model pulled. Usage: node scripts/agent-fidelity.mjs [model] [runs]
import { readFileSync } from "node:fs";
globalThis.__realFetch = globalThis.fetch;
const model = process.argv[2] || "llama3.2:latest";
const runs = Number(process.argv[3] || 3);
const { Planner } = await import("../dist/planner/js/planner.js");
const p = new Planner(); p.setTranscript(JSON.parse(readFileSync(new URL("../data/demo-transcript.json", import.meta.url))));
const req = p.requestText();
let failures = 0;
for (const slug of ["aldermoor", "brightwater", "larchfield"]) {
  const dir = new URL(`../dist/desks/${slug}/`, import.meta.url);
  const policy = JSON.parse(readFileSync(new URL("policy.json", dir)));
  globalThis.fetch = async () => ({ ok: true, json: async () => policy });
  const { DeskCore } = await import(new URL("js/desk-core.js", dir).href);
  const result = await DeskCore.assess(req);
  const net = JSON.parse(readFileSync(new URL(`${slug}_transfer_desk.network.json`, dir)));
  const front = net.tools[0];
  const system = front.instructions.replace("{grounding_rules}", net.commondefs.replacement_strings.grounding_rules);
  for (let i = 0; i < runs; i++) {
    const body = { model, stream: false, options: { temperature: 0.2 }, messages: [
      { role: "system", content: system }, { role: "user", content: req },
      { role: "assistant", content: "", tool_calls: [{ function: { name: "website_evaluate_transfer", arguments: { request: req } } }] },
      { role: "tool", content: JSON.stringify({ status: "succeeded", result }) } ] };
    const res = await (await globalThis.__realFetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify(body) })).json();
    const text = res.message?.content ?? "";
    const firstOk = text.trim().split("\n")[0].trim() === result.summary_line;
    const containsLine = text.includes(result.summary_line);
    const noFail = !/NO-ASSESSMENT|failed|could not/i.test(text);
    const ok = containsLine && noFail;
    if (!ok) failures++;
    console.log(`${slug} run ${i + 1}: summary first=${firstOk} present=${containsLine} no-false-failure=${noFail}`);
    if (!ok) console.log("   ", text.slice(0, 240).replace(/\n/g, " | "));
  }
}
console.log(failures ? `FAIL ${failures}` : "ALL OK");
process.exit(failures ? 1 : 0);
