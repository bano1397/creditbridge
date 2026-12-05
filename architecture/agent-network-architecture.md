# Agent networks
## Planner: `creditbridge_planner`
- `creditbridge_advisor` (front): talks to the student; tools: `transcript_analyst`, 3 desk network URLs, website_* actions. Rules: facts only from tool results; never call results "official"; one call per desk with the exact prepared request; on decline or error say so.
- `transcript_analyst`: reads the transcript via `website_get_transcript_summary`; answers what was taken, credits, grades. No partner tools.
- website actions: `get_transcript_summary` (read), `prepare_requests` (read → canonical request per selected desk), `record_assessment` (write, reversible: stores the agent-reported totals for verification), `get_comparison` (read: recomputed results, disagreements, pathway), `request_official_review` (irreversible, simulated).

## Each desk: e.g. `aldermoor_transfer_desk`
- `aldermoor_registrar` (front): "Assesses transfer credit for courses from other institutions under Aldermoor University's published transfer policy (fictional institution)". Tools: `equivalency_specialist`, website_* `get_policy` (read).
- `equivalency_specialist`: calls `website_evaluate_transfer({source, courses})` → structured, cited outcomes; returns a summary with totals and clause IDs.
- Bridge shares `evaluate_transfer` and `get_policy` (read, `"*"`), so any agentic site can ask.

## Request format (canonical, built deterministically by the planner)
`Assess transfer from WMC: CS101 B+, CS110 A-, MATH140 C, … (20 courses)`. Only codes and grades. About 180 characters for 20 courses, so the consent card shows the first 140. Mitigation: our own share preview shows the full text before Compare.
