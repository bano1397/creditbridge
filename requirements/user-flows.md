# User flows
## Main flow (student)
Landing → "Try with a sample transcript" (or Upload) → Transcript review (20 rows, privacy note: "stays in this browser") → Choose institutions (3 cards) → **Share preview** (the exact text per institution) → Compare → for each institution the runtime **consent card** appears (Allow / Decline) → progress timeline (Asking Aldermoor… done) → **Results**: summary cards per institution, Disagreements panel, Course matrix (click a cell → evidence drawer with the clause text), Pathway → optional **Request official review** (dialog → simulated reference) → chat for follow-ups at any time.

## Desk flow (registrar or visitor on an institution's own site)
Institution home → Transfer policy page (human-readable clauses with IDs) → Course catalog → the site's own assistant ("Does WMC CS101 count here?") → answer citing the clause.

## Agent-to-agent flow
Planner front agent → website_prepare_requests (read) → three partner tool calls with the canonical request → each desk's front agent → its equivalency specialist → bridge read `evaluate_transfer` (on the desk origin) → cited answer → planner → website_record_assessment (write, reversible: stores the agent's reported totals) → page recomputes from the desk's public policy → dashboard.
