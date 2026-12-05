// Registers this desk's operations as website_* tools for its own assistant.
import { DeskCore } from "./js/desk-core.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.policyAction());
    actions.register(SiteActions.evaluateAction());
  }

  static policyAction() {
    return {
      name: "get_transfer_policy",
      description: "Read this institution's published transfer policy: minimum grade, pass/fail rule, credit limit, which source institutions have a transfer table, and every clause with its ID. Changes nothing. Call it before answering a question about transfer rules.",
      effect: "read",
      inputSchema: { type: "object", properties: { request: { type: "string", maxLength: 500, description: "Optional; ignored." } }, additionalProperties: false },
      execute: () => DeskCore.summary(),
    };
  }

  static evaluateAction() {
    return {
      name: "evaluate_transfer",
      description: "Assess courses from another institution under this institution's published policy, with the deterministic rules engine. Pass the request text exactly as you received it, such as 'Assess transfer from WMC: CS110 A, MATH151 B+'. Returns summary_line, totals and one row per course with outcome, equivalent, credits, clause and reason. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["request"],
        properties: {
          request: { type: "string", minLength: 10, maxLength: 2000, description: "The assessment request text, copied exactly." },
        },
      },
      execute: (args) => DeskCore.assess(args.request),
    };
  }
}

export const registerActions = SiteActions.registerActions;
export { SiteActions };
