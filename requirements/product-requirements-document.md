# CreditBridge: product requirements document
Tagline: *Your academic credits shouldn't get lost when you move.*
Status: draft v1, 5 Dec 2026. Concept frozen pending Shehar Bano's approval.

## Problem
Students moving between institutions (community college to university, one university to another, or across countries) cannot easily tell which completed courses another institution would recognise. Each institution publishes its own transfer rules: equivalency tables, minimum grades, credit caps, recency limits, residency rules, lab requirements. These are scattered across pages and PDFs, so a student must research each institution separately and interpret inconsistent rules. (Public statistics on credit loss will be cited in the write-up only after we read and link the original source. No numbers before that.)

## Solution
An open agentic website where:
- each institution runs its **own transfer desk**: its own origin, agent network, published policy and evaluation code
- the student's **planner** keeps their transcript in the browser, shows exactly what will be shared, asks permission per institution, sends only anonymous course codes and grades, and gathers each desk's own assessment
- the planner **recomputes every figure** from the institution's public policy, flags any mismatch with what the agent said, highlights where the institutions **disagree**, and suggests a pathway
- results are always labelled a **preliminary assessment**, never an official decision. Optionally the student can send a (simulated) request for official review, with explicit confirmation.

## Stakeholders
| Stakeholder | Need |
|---|---|
| Student (primary) | A trustworthy, fast, private comparison of where their credits count |
| Institution (registrar) | Publish its rules once, in a form any agent can apply correctly; keep control of its own decisions |
| Institution's agent | A small, grounded network that answers only from its policy |
| Planner agent | Coordinates consent, requests, verification and explanation |
| Hackathon judges | See real cross-origin agent interoperation, spec conformance, a polished product and an honest problem case |

## Scope
In: a planner site; 3 fictional institution desks plus 1 fictional source college catalog; a deterministic engine; a comparison dashboard; disagreement detection; pathway suggestions; a simulated review request; BYOK settings; tests; deployment; the Transfer Desk Kit (template and docs).
Out: real university data or integrations, accounts and sign-in, servers or databases, PDF OCR of real transcripts (stretch: a CSV/JSON upload with strict validation), payments, languages other than English.

## Success measures (all measured, none invented)
- Official checks: build_network --check passes for all 4 sites, and check_partner passes for each desk from the planner origin on the live HTTPS URLs.
- All 7 spec section 6 behaviours demonstrated by tests or recorded evidence.
- The e2e journey passes on the live site with at least one free model, and is tested with a small model (Ollama local, about 4B parameters).
- 0 dashboard figures that differ from the deterministic engine's output (asserted by tests).
- Video under 2:00, narrated by Shehar Bano.
