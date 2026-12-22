// Turns a runtime or model-provider error into one plain sentence that says what to do next.
// It never hides a failure as a result: the institution still shows as not answered.
const RULES = [
  [/HTTP 429|rate.?limit/i, "The AI model is busy or its free limit is reached, so this institution has no result yet. Wait a minute and ask again, or choose another free model in AI model settings."],
  [/HTTP 40[13]|invalid.*key|unauthori[sz]ed/i, "The AI provider did not accept the key. Check it in AI model settings, then ask again."],
  [/HTTP 402|insufficient|credit limit/i, "The AI provider says this key has no credit for the chosen model. Choose a free model in AI model settings, then ask again."],
  [/HTTP 404|no endpoints/i, "The AI provider does not offer the chosen model. Choose another one in AI model settings, then ask again."],
  [/HTTP 5\d\d/i, "The AI provider had a problem. Wait a minute, then ask again."],
  [/window cancelled|bridge unavailable|failed to fetch|networkerror|load failed/i, "The connection to this institution's site failed. Check your internet connection, then ask again."],
  [/deadline|timed? ?out|limit of/i, "This institution's agent took too long. Ask again, or choose fewer institutions."],
];

export function friendlyError(raw) {
  const text = String(raw ?? "");
  const rule = RULES.find(([pattern]) => pattern.test(text));
  return rule ? rule[1] : "This institution's agent could not answer. Ask again; the advisor panel shows the details.";
}
