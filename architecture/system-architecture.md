# System architecture

```
                 Student's browser (all agents execute here)
 ┌──────────────────────────────────────────────────────────────────────┐
 │ creditbridge.pages.dev  (Planner origin)                             │
 │  UI (transcript, consent-aware compare, dashboard)                   │
 │  official runtime/  ── LLM calls ──► visitor's router (BYOK / free)  │
 │  site-actions.js (website_* tools)   transfer-engine (recompute)     │
 │      │ partner tool call (after consent card)                        │
 │      ├──────────────► hidden iframe: aldermoor.pages.dev/bridge/     │
 │      ├──────────────► hidden iframe: brightwater.pages.dev/bridge/   │
 │      └──────────────► hidden iframe: larchfield.pages.dev/bridge/    │
 │            (each runs ITS OWN evaluate_transfer on ITS OWN origin)   │
 └──────────────────────────────────────────────────────────────────────┘
   GET (CORS, public): agent-manifest.json, *.network.json, links.json, policy.json
```
Names are working titles for fictional institutions. Final hostnames depend on availability.

Components:
1. **Planner site** (static): app UI + official runtime + `site-actions.js` + `transfer-engine` copy for recomputation.
2. **Three desk sites** (static, separate origins): human pages (policy, catalog), own network (registrar front agent + equivalency specialist), `bridge/bridge-actions.js` sharing `evaluate_transfer` (read, `callerOrigins: "*"`), `policy.json`.
3. **Source catalog** (Westmere CC, fictional): a public JSON on the planner origin (or a 5th small site if time allows).
4. **transfer-engine** (packages/transfer-engine): a pure, deterministic ES module, unit-tested, copied into each site at build time by `scripts/sync-engine.mjs` (each site stays self-contained).
5. **Transfer Desk Kit**: the desk template + engine + docs = community contribution.

Agents never decide: they call deterministic actions and explain results. The LLM is the coordinator and explainer only.
