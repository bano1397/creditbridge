# Specification compliance

Against the Open Agentic Web MVP spec, Profile 0.3, and the Devpost submission requirements.

Status key:
- **Verified**: there is evidence (a named test, a command output or a log).
- **Implemented**: built but not yet independently verified.
- **Open**: not done.

Updated 26 December 2026. The planning version of this matrix is [`requirements/specification-compliance-matrix.md`](../requirements/specification-compliance-matrix.md).

| Spec ref | Requirement | CreditBridge | Evidence | Status |
|---|---|---|---|---|
| Devpost | Public conforming network JSON | planner + 3 desk networks on HTTPS | `curl` 200 on all four, `check_partner` OK live | Verified |
| Devpost | Runtime runs the network in the browser | official runtime, unchanged | `diff -rq` against upstream commit ffae6f2: no differences | Verified |
| Devpost | Interaction interface | planner page + runtime chat; each desk has its own chat | e2e `journey.test.mjs`, screenshots | Verified |
| Devpost | LLM / key settings | runtime AI model settings panel | used in the local run (Ollama) | Verified (local) |
| Devpost | Acts on the site; calls other sites | site actions; planner calls 3 desks | manual local run 5 Dec; `check_partner` | Verified (local run) |
| 2 / 2.1 | Neuro SAN data model, unique names, schemas | official `build_network.mjs --check` | `npm run check`: exit 0 on all four | Verified |
| 2.1 | Private context denied by default | no allow rules in any network | network JSON has no sly_data allow fields | Implemented |
| 2.2 | Data only, no includes | resolved by the official build | `npm run check` | Verified |
| 3.1 | Validate before calling a model | runtime + build | `negative.test.mjs`: unparseable HOCON, missing tool | Verified |
| 3.1 | Agent loop and delegation, 2+ agents | advisor + transcript analyst | build check (analyst reachable) | Verified |
| 3.1 | Write/irreversible actions need confirmation | `request_official_review` irreversible, dialog | e2e: official review dialog test | Verified |
| 3.1 | Report outcomes accurately | actions return ok or a reason | `planner.test.mjs`, `desk-answer.test.mjs` | Verified |
| 3.1 | Bounded execution | runtime limits (4 partner calls, 1 per partner, 24 agent calls, 90 s) + max_steps | `negative.test.mjs` over-budget test | Verified |
| 3.2 | Peer by URL, exact name | desk URLs in tools | `check_partner` live | Verified |
| 3.2 | Peer runs on the caller's router; key never sent to peer | runtime | desk server logs: 0 Authorization headers, 0 cookies (local run) | Verified (local) |
| 3.2 / 5 | Consent before each third-party contact | runtime card with origin and request | local run, and live run 22 Dec: 0 requests to the declined desk | Verified |
| 3.2 | Closed peer policy, cycle stop | `allowed_peers` closed | `negative.test.mjs`: denied origin (build + runtime), cycle | Verified |
| 3.3 | Public files with CORS | `_headers` | e2e CORS test, live and local | Verified |
| 3.3 | HTTPS in production | Cloudflare Pages | live `curl` | Verified |
| 4 | BYOK key handling | runtime | — | Implemented (runtime) |
| 4 | No third-party scripts; CSP | no CDNs; CSP on the sandbox worker; nosniff everywhere | `_headers`, e2e header test | Verified |
| 5 | Peer output is data, not instructions | grounding rules; dashboard from recomputation only | `planner.test.mjs` mismatch test | Verified |
| 5 | Observable execution | runtime timeline + agents panel | screenshots | Verified |
| 6 | Two-agent network on HTTPS | planner | live | Verified |
| 6 | Default router path and BYOK path | manifest router = OpenRouter free model; visitor key | live run 22 Dec: visitor's own key on the default router | Verified |
| 6 | Grounded capability from a second origin | desk tools via bridge | live run 22 Dec: both allowed desks' tools ran on their own origins | Verified |
| 6 | Key never at the second site | desk logs | local logs | Verified (local) |
| 6 | sly_data absent at peer | runtime default | `tests/protocol/private-data.test.mjs` | Verified |
| 6 | Visible errors: invalid network, cycle, over budget, denied origin | runtime + build | `tests/protocol/negative.test.mjs` (7 tests) | Verified |

"Verified (local)" means it was observed on the local four-origin setup, which uses the same `_headers` as production, but not yet on the live sites with a hosted model.
