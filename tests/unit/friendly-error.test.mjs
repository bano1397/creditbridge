import test from "node:test";
import assert from "node:assert/strict";
import { friendlyError } from "../../app/planner/js/friendly-error.js";

test("provider errors become plain advice without raw JSON", () => {
  // The first message was seen live on 22 December 2026.
  const live = 'Error from aldermoor-transfer-desk.pages.dev: LLM HTTP 429: {"error":{"message":"Provider returned error","code":429}}';
  assert.match(friendlyError(live), /busy|free limit/);
  assert.match(friendlyError("LLM HTTP 401: x"), /did not accept the key/);
  assert.match(friendlyError("LLM HTTP 402: x"), /free model/);
  assert.match(friendlyError("Action window cancelled; action not started."), /connection/);
  assert.match(friendlyError("Skipped x: the composition deadline was reached"), /too long/);
  for (const raw of [live, "something new {json}", undefined]) assert.doesNotMatch(friendlyError(raw), /[{}]/);
});
