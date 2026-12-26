// Student-initiated direct linking (spec section 1.1: "A user or an agent in the caller
// network MAY initiate a request to use another published agent network").
// The Compare button asks each selected desk through the official runtime's own
// dispatchToolCall for remote networks: the same consent card, allowed_peers check,
// per-turn budget, fetch-and-run of the desk's published network on the visitor's model,
// and trace as a model-initiated call. The exact request text comes from the page,
// so no model can alter it on the way out.
import { dispatchToolCall } from "../runtime/runner.js";

// onAnswer hears about each desk as soon as it finishes, so one slow desk does not hide another's failure.
export async function askDesks(engine, desks, requestText, onAnswer = () => {}) {
  if (!engine.top) await engine.loadTop();
  const top = engine.top;
  const span = engine.trace.start("run", { origin: new URL(top.base).host, input: `CreditBridge: ask ${desks.length} institution desks` });
  const chain = [`${top.base}::${top.network.name}`];
  const ctx = engine._makeCtx({
    network: top.network, base: top.base, bundleUrl: top.bundleUrl, integrity: top.integrity,
    manifest: top.manifest, llm: top.llm, slyData: {}, chain, isTop: true, history: [],
    composition: { remoteCalls: 0, peerCalls: new Map(), maxRemoteCalls: 4, maxCallsPerPeer: 1, agentCalls: 0, maxAgentCalls: 24, deadline: Date.now() + 90_000 },
  });
  try {
    const ask = async (d) => {
      try {
        const text = await dispatchToolCall(ctx, { kind: "remote", url: d.url, label: `${d.name} (fictional)` }, { request: requestText }, span, chain);
        return { slug: d.slug, text: typeof text === "string" ? text : JSON.stringify(text) };
      } catch (e) {
        return { slug: d.slug, error: e.message };
      }
    };
    const answers = await Promise.all(desks.map(async (d) => { const answer = await ask(d); onAnswer(answer); return answer; }));
    engine.trace.end(span, {});
    return answers;
  } catch (e) {
    engine.trace.fail(span, e);
    throw e;
  }
}
