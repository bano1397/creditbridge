// Reads this desk shares with other agentic websites. They run here, in a hidden frame on
// this desk's own origin, with this desk's own code and published policy.
// Both reads return only public policy facts, or the result of applying the public
// policy to the caller's own input, so they are shared with every site ("*").
// No write is shared.
import { SiteActions } from "../site-actions.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    for (const def of [SiteActions.policyAction(), SiteActions.evaluateAction()]) {
      actions.register({ ...def, availability: "bridge", callerOrigins: BridgeActions.EVERY_SITE });
    }
  }
}

export const registerActions = BridgeActions.registerActions;
