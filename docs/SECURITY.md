# Security

Threat model: [`architecture/threat-model.md`](../architecture/threat-model.md). Requirements SR1–SR12: [`requirements/security-requirements.md`](../requirements/security-requirements.md).

## Design

- **Static sites only.** No server code, no database, no accounts. Nothing on the server can be broken into to steal data, because the server holds none.
- **Official runtime unchanged.** The runtime handles network validation, consent, budgets and BYOK. We do not patch it.
- **Closed peer policy.** The planner can contact only the three desk origins in `allowed_peers`. Desks contact no one.
- **Read-only partner tools.** Desks expose only `get_transfer_policy` and `evaluate_transfer`, both read-only, through the official bridge.
- **One irreversible action, simulated.** `request_official_review` is marked irreversible, needs a confirmation dialog, and sends nothing (it returns a `DEMO-` reference).
- **Model output is never trusted for numbers.** The planner recomputes every result from the published policy. A changed total or a changed request is shown as a mismatch.
- **Untrusted input.** Uploaded transcripts are validated: at most 60 courses, credits 1–12, known grades, code format, 200 KB limit, text fields truncated. All rendering uses `textContent`, never `innerHTML` with data.
- **Headers.** `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every file. A strict CSP on the runtime's sandbox worker. CORS only where the spec needs it (agent files, `policy.json`, `/data/*`).
- **No third-party scripts.** No CDNs, analytics or trackers.

## Keys

The visitor's model key is handled only by the official runtime (BYOK). It is used for requests to the model provider the visitor chose. It is not sent to the desk sites: local desk logs show 0 Authorization headers.

The repository contains no keys. `.env*`, `*.key` and `.wrangler/` are git-ignored, and `privacy/request.test.mjs` checks published files for key-like strings.

## Tests

`tests/security/upload.test.mjs`, `tests/protocol/negative.test.mjs` and `tests/privacy/request.test.mjs`. See [TESTING.md](TESTING.md).

## Reporting a problem

Open an issue on the GitHub repository. This is a demonstration project with fictional data; please do not include real personal data in reports.
