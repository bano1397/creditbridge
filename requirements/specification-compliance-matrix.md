# Specification compliance matrix
Status key: Planned → Implemented → **Verified** (only with evidence: a test name or log file). Everything is currently **Planned**.

| Spec ref | Requirement | CreditBridge implementation | Evidence to collect | Status |
|---|---|---|---|---|
| Devpost submission | Public conforming .json network | `creditbridge_planner.network.json` + 3 desk networks | live URL curl | Planned |
| Devpost submission | Runtime file runs network in browser | official `runtime/` copied unchanged | diff against upstream = empty | Planned |
| Devpost submission | Interaction interface | planner UI + runtime chat; each desk's own chat | screenshots | Planned |
| Devpost submission | LLM/key config UI | runtime ⚙ AI model settings | screenshot | Planned |
| Devpost submission | Interacts with the website; calls or is called by other sites | website_* actions; planner calls 3 desks; desks callable by anyone | trace + check_partner | Planned |
| 2 / 2.1 | Neuro SAN HOCON data model; metadata, front agent, unique names, schemas, instructions, tools | official build_network | build --check | Planned |
| 2.1 | Private context deny-by-default; explicit allow fields | no allow rules | network JSON inspection + test | Planned |
| 2.2 | Data-only; no local includes or env | build resolves | build --check | Planned |
| 3.1 | Validate before model call | runtime | negative test (broken network) | Planned |
| 3.1 | Agent loop, delegation, bounded history | runtime; 2+ agents per network | trace | Planned |
| 3.1 | Site actions with schema, effect, handler; confirmation for write/irreversible | site-actions.js; review request irreversible | unit + e2e | Planned |
| 3.1 | Report outcomes accurately; unknown outcome; no repeat | action returns ok/refusal; throw = unknown | unit test | Planned |
| 3.1 | Bounded execution | runtime limits + max_steps | config | Planned |
| 3.2 | Peer reference by URL; manifest exact-name resolution; fail if no match | desk URLs in tools | protocol test with a wrong name | Planned |
| 3.2 | Peer runs locally on the caller's router; key never to peer | runtime | desk server log (no Authorization) | Planned |
| 3.2 / 5 | Consent before each third-party contact, names origin and purpose | runtime card + link_labels | e2e network log before Allow | Planned |
| 3.2 | Per-hop policy, cycle stop | allowed_peers closed | protocol test | Planned |
| 3.3 | agent-manifest.json, network JSON, links.json public with CORS | `_headers` | check_partner live | Planned |
| 3.3 | HTTPS in production | Cloudflare Pages | curl -I | Planned |
| 4 | Default router + optional BYOK; key handling; delete profile | runtime; default OpenRouter free model | manual + test | Planned |
| 4 | Minimise third-party scripts; CSP | no CDNs; CSP header | header check | Planned |
| 5 | Peer instructions untrusted | partner_rules; dashboard from recomputation only | hostile-answer test | Planned |
| 5 | User-owned writes; observable execution | runtime dialog; activity timeline + agents panel | screenshot | Planned |
| 6 | Two-agent network on HTTPS | planner: coordinator + transcript analyst | live | Planned |
| 6 | Default router path + BYOK path | both demonstrated | video/test log | Planned |
| 6 | Internal agent + grounded capability | delegation + website_*/bridge read | trace | Planned |
| 6 | Load exact named network from a second origin after approval | 3 desk origins | e2e | Planned |
| 6 | Key never at second site, router unchanged | desk log | log file | Planned |
| 6 | sly_data absent at peer | test | test | Planned |
| 6 | Visible errors: invalid network, cycle, over budget, denied origin | dedicated protocol test pages/tests | test output | Planned |
