import { readFileSync } from "node:fs";
export const root = new URL("../", import.meta.url);
export const readJson = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
export const engine = await import(new URL("packages/transfer-engine/engine.js", root).href);
export const policies = {
  aldermoor: readJson("data/aldermoor-policy.json"),
  brightwater: readJson("data/brightwater-policy.json"),
  larchfield: readJson("data/larchfield-policy.json"),
};
export const transcript = readJson("data/demo-transcript.json");
export const pairs = transcript.courses.map((c) => ({ code: c.code, grade: c.grade }));
