// sly_data (private session data) must not cross to a university. CreditBridge grants no `allow` block,
// so the vendored runtime's own filter must return nothing for every agent in the built network.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const kernel = await import(new URL("../../vendor/agentify-website/runtime/kernel.js", import.meta.url).href);
const read = (site, name) => JSON.parse(readFileSync(new URL(`../../dist/${site}/${name}.network.json`, import.meta.url), "utf8"));
const secret = { student_name: "Test Person", student_id: "0000" };
const NETWORKS = [["planner", "creditbridge_planner"], ...["aldermoor", "brightwater", "larchfield"].map((s) => [`desks/${s}`, `${s}_transfer_desk`])];

for (const [site, name] of NETWORKS) {
  test(`private data: no agent in ${name} may pass sly_data on or back`, () => {
    const { tools } = read(site, name);
    assert.ok(tools.length > 0);
    for (const spec of tools) {
      assert.deepEqual(kernel.filterSlyData(secret, kernel.allowedDownstreamSly(spec) || []), {}, `${spec.name} downstream`);
      assert.deepEqual(kernel.filterSlyData(secret, kernel.allowedUpstreamSly(spec) || []), {}, `${spec.name} upstream`);
    }
  });
}

test("private data: the filter does pass a key when a network allows it, so the checks above can fail", () => {
  const spec = { allow: { to_downstream: { sly_data: ["student_id"] } } };
  assert.deepEqual(kernel.filterSlyData(secret, kernel.allowedDownstreamSly(spec)), { student_id: "0000" });
});

test("private data: traces keep the names of private fields but never the values", () => {
  assert.ok(!JSON.stringify(kernel.redactSlyData(secret)).includes("Test Person"));
});
