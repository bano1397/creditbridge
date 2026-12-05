# Functional requirements
Priority: M = must, S = should, C = could. Each requirement's acceptance criterion (AC) is testable.

| ID | Requirement | Pri | Acceptance criterion |
|---|---|---|---|
| FR1 Onboarding | The landing page explains in under 30 words what CreditBridge does and that results are preliminary | M | Text visible above the fold at 1280×800 and 390×844. The "preliminary, not an official decision" notice is visible on the landing and results screens |
| FR2 Sample transcript | One click loads a labelled demo transcript: 20 courses, 60 credits, codes, titles, grades, credits, descriptions | M | The loaded table shows 20 rows and a 60-credit total, with a "Demonstration data" badge |
| FR3 Upload | The student can upload a transcript as JSON or CSV in the documented format | S | Valid files load; invalid files show a specific error and nothing changes; max 200 KB; no HTML is rendered from the file |
| FR4 Normalisation | Codes are normalised (case, spaces, dashes) and grades mapped to a 4.0 scale; unknown grades are flagged | M | Unit tests for "cs-101", " CS 101 ", "Cs101" → "CS101"; "B+" → 3.3; "P" → pass flag; "Z" → error |
| FR5 Discovery | The planner lists the institutions it can ask (from its manifest's partners), each with its origin and a link to its own site | M | 3 cards show name, host, and "fictional institution" label |
| FR6 Selection | The student selects 1 to 3 institutions | M | 0 selected disables Compare; 4 is impossible |
| FR7 Share preview | Before running, the UI shows the exact text that will go to each institution (no name, ID or birth date) | M | The preview string equals the request the agent sends (test); it contains no transcript identity fields |
| FR8 Consent | No contact with an institution's origin happens before the student allows the runtime consent card for it | M | e2e: no request to the desk origin appears in the network log before Allow; Decline gives an honest "not asked" result |
| FR9 Agent communication | The planner agent calls each selected desk's network by URL; each desk's agent runs its own `evaluate_transfer` read on its own origin | M | Trace shows 3 remote calls; the desk server log shows bridge-frame requests from the desk origin |
| FR10 Evaluation | Each desk evaluates every course against its own policy: equivalency table, min grade, credit cap, recency, lab rule, residency limit, non-transferable list | M | The engine's unit tests cover each rule; the fixture expects exact outcomes |
| FR11 Evidence | Every course outcome cites the policy clause ID and its text from that desk's published policy | M | 100% of outcomes have a clause ID that exists in the policy file (test) |
| FR12 Response validation | The planner recomputes each desk's result from the desk's public policy and compares it with the agent's reported totals | M | Injected mismatch → visible "Answer differs from published policy" warning; the dashboard always shows the recomputed numbers |
| FR13 Comparison | The dashboard shows recognised, not recognised, uncertain and total credits per institution, plus a course-by-course matrix | M | Totals equal the engine output; the matrix has 20 rows × N institutions |
| FR14 Disagreement | Courses with different outcomes across institutions are highlighted with each institution's reason | M | Fixture: at least 3 disagreement courses are detected and listed |
| FR15 Uncertainty | Courses with no table match are "Needs manual review", never guessed; description similarity is shown only as a hint | M | Unknown course → "uncertain" in all engines; no title-only match counts as recognised (test) |
| FR16 Pathway | Ranks institutions by recognised credits and lists the remaining requirements and courses to retake | S | The ranking is deterministic and the text uses only engine facts |
| FR17 Review request | The student can request an official review from one institution; irreversible; shows destination and content; simulated in the demo | M | Dialog shows institution, courses and "simulated"; Cancel does nothing; Confirm returns a reference marked DEMO |
| FR18 Errors | Desk offline, declined consent, over budget, invalid network, malformed answer: each gives a clear message and partial results continue | M | Protocol and e2e tests for each case |
| FR19 LLM settings | The runtime's ⚙ settings: provider, model, key, Connect with OpenRouter, delete saved profile | M | Visible; the key is never in a URL, file or request to a desk (test plus log) |
| FR20 Chat | A chat panel where the student can ask follow-ups ("why did Aldermoor reject MATH140?") answered from evidence | M | Sample queries answered from tool results; out-of-scope questions are declined |
| FR21 Desk sites | Each institution's own site has a public catalog, its transfer policy page and its own chat assistant | M | Each desk passes build --check and works standalone |
| FR22 Transfer Desk Kit | A documented template so any institution can publish its policy as an agentic desk | S | The kit folder plus README; a desk built from it passes the checks |
