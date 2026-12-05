import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const req = "Assess transfer from WMC: PHYS101 B, CS295 B+, CS110 A, XX9 Q";
for (const slug of ["aldermoor", "brightwater", "larchfield"]) {
  test(`${slug}: answer_text is built only from the policy result and starts with the totals line`, async () => {
    const dir = new URL(`../../dist/desks/${slug}/`, import.meta.url);
    const policy = JSON.parse(readFileSync(new URL("policy.json", dir)));
    const real = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => policy });
    try {
      const { DeskCore } = await import(new URL("js/desk-core.js", dir).href);
      const r = await DeskCore.assess(req);
      assert.equal(r.ok, true);
      const lines = r.answer_text.split("\n");
      assert.equal(lines[0], r.summary_line);
      assert.equal(Object.keys(r)[0], "answer_text", "answer_text first so trace previews show totals");
      for (const c of r.courses) assert.ok(r.answer_text.includes(c.code), c.code);
      assert.match(r.answer_text, /Only the Registrar makes the official decision\.$/);
    } finally { globalThis.fetch = real; }
  });
}
