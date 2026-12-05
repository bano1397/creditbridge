// The planner's operations as website_* tools for its agents.
import { App } from "./js/planner.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_transcript_summary",
      description: "Read the student's transcript on this page: source institution, course count, total credits and each course's code, title, credits, grade and term. Never includes the student's name or ID. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: { request: { type: "string", maxLength: 500, description: "Optional; ignored." } }, additionalProperties: false },
      execute: () => App.page.summary(),
    });
    actions.register({
      name: "prepare_requests",
      description: "Get the exact assessment request to send to each selected institution, and which institution tools to call. Call it before contacting institutions. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: { request: { type: "string", maxLength: 500, description: "Optional; ignored." } }, additionalProperties: false },
      execute: () => App.page.prepare(),
    });
    actions.register({
      name: "get_comparison",
      description: "Read the verified comparison: credits per institution recomputed from each institution's published policy, verification status, disagreements with each institution's reason and clause, and ranked pathways. Use these numbers, not numbers from partner replies. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: { request: { type: "string", maxLength: 500, description: "Optional; ignored." } }, additionalProperties: false },
      execute: async () => { await App.ready?.(); return App.page.comparison(); },
    });
    actions.register({
      name: "request_official_review",
      description: "Call it only when the student asks. Requests an official review of the uncertain and not-recognised courses from one institution. This demo simulates it: nothing is sent. The browser asks the student to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["institution"],
        properties: { institution: { type: "string", enum: App.deskNames, description: "The institution's full name." } },
      },
      execute: (args) => App.page.requestReview(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
