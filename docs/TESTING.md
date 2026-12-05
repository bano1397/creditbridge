# Testing

| Suite | Folder | What it covers | Command |
|---|---|---|---|
| Unit | `tests/unit/` | the transfer engine: grade rules, pass/fail, lab rule, credit limit, unlisted courses, disagreements, ranking, verification | `npm test` |
| Integration | `tests/integration/` | planner logic on the generated sites (consent before policy fetch, mismatch and tampering detection); desk answers | `npm test` |
| Privacy | `tests/privacy/` | the shared request and published files contain no identity or secrets | `npm test` |
| Security | `tests/security/` | malformed uploads, HTML in fields, CSV formula cells, size limit | `npm test` |
| Protocol | `tests/protocol/` | spec section 6 failures: invalid network, missing tool, denied origin (build and runtime), cycle, budgets | `npm test` |
| Browser | `tests/e2e/journey.test.mjs` | sample transcript, share preview, bad upload, mobile layout, the three desks, CORS headers, results with evidence drawer | `npm run test:e2e` |
| Accessibility | `tests/e2e/a11y.test.mjs` | axe-core WCAG 2.1 A/AA on all four sites | `npm run test:e2e` |
| Model fidelity | `scripts/agent-fidelity.mjs` | how faithfully a small local model relays the desk answer | `node scripts/agent-fidelity.mjs [model] [runs]` |

## Running

```bash
npm run build          # tests read the generated dist/
npm test
npm run serve          # in another terminal, for browser tests
npm run test:e2e
CB_ENV=prod npm run test:e2e   # against the live sites
```

Browser tests save screenshots to `tests/e2e/.artifacts/` (not committed). Results of the latest run are in [TEST-REPORT.md](TEST-REPORT.md).

## Rule

A test is reported as passing only after it has actually run and passed. Anything not run is listed as not run.
