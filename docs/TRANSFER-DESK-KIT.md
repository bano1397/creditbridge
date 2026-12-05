# Transfer Desk Kit

The kit turns a transfer policy file into a complete open agentic website: a public page that explains the rules, a course checker, and an agent that other sites (such as CreditBridge) can call after the student agrees. The three demo desks are built from this kit.

## What you get

- `index.html`: rule cards, a course checker, the full list of clauses, and the articulation table.
- An agent network (`<slug>_transfer_desk.network.json`) with one front agent that answers through two **read-only** site tools:
  - `get_transfer_policy`: returns the published policy.
  - `evaluate_transfer`: applies the policy to a course list and returns a ready-written answer plus totals.
- `bridge/bridge-actions.js`: shares those two read-only tools with other origins, so a calling site can run them on your origin.
- `agent-manifest.json` with a **closed** peer policy (your desk calls no one) and `links.json`.
- `_headers` with CORS on the public agent files and `policy.json`.

The desk never asks for names, IDs, passwords or payment details, and it cannot enrol anyone or make an official decision.

## Make your own desk

1. Copy a policy file, for example `data/aldermoor-policy.json`, and edit it. The fields are:
   - `institution` (`id`, `name`, `fictional`, `summary`), `version`, `effective`, `notice`
   - `rules`: `min_grade`, `accept_pass_fail`, `max_transfer_credits`, and the clause id cited for each rule (`clause_min_grade`, `clause_pass_fail`, `clause_cap`, `clause_unlisted`, `clause_failed`, `clause_lab`)
   - `clauses`: a list of `{id, text}`, one for every rule you cite
   - `articulation`: per source institution, one entry per course with `type` (`direct`, `elective` or `none`), `equivalent`, `credits`, `clause`, and optionally `lab_required` / `source_has_lab`.

   `validatePolicy` in `packages/transfer-engine/engine.js` checks the file and refuses bad input.
2. Add your desk to `data/desks.json` (slug, id, name, colours, tagline, local and production origin).
3. Run `npm run build`. `scripts/sync.mjs` fills the template in `app/desk-template/`, and the official `build_network.mjs` builds and checks the network.
4. Run `npm run serve` and open your desk locally. Try the course checker.
5. Deploy the folder `dist/desks/<slug>` to any static host with HTTPS that honours `_headers` (Cloudflare Pages works on the free plan).
6. Check it with the official partner checker:

   ```bash
   node vendor/agentify-website/scripts/check_partner.mjs https://<your-desk>/<slug>_transfer_desk --origin https://creditbridge-planner.pages.dev
   ```

## How decisions are made

`evaluate()` applies the rules in a fixed order and records evidence for every course:

1. Unreadable course code or grade, or a duplicate: **needs review**.
2. Failed grade: **not recognised**.
3. Pass/fail grade where the policy does not accept it: **not recognised**.
4. Not in the articulation table: **needs review** (a registrar must look at the syllabus).
5. Listed as not transferable (`none`): **not recognised**.
6. Lab required but the source course had none: **not recognised**.
7. Below the minimum grade: **not recognised**.
8. Otherwise **direct** equivalent or **elective**, as listed.
9. Finally the credit limit is applied, direct credits first, then electives; anything over the limit becomes **not recognised** with the limit clause.

Each result carries the clause ids and their text. The same function runs on the desk and in the planner's verification, so the two can be compared exactly.

## Why the answer is pre-written

Small free models sometimes drop or reword numbers. `evaluate_transfer` returns `answer_text`, written by code from the policy result, and the agent's instructions are to relay it unchanged. In our tests with a 3-billion-parameter local model this gave 9 correct answers out of 9 (see [TEST-REPORT.md](TEST-REPORT.md)). The first line is a machine-readable totals line that callers can verify.
