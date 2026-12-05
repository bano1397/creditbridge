# Security and privacy requirements
| ID | Requirement | Verification |
|---|---|---|
| SR1 | The transcript is kept in page memory (optionally sessionStorage); never in URLs, published files or logs | privacy test |
| SR2 | Data minimisation: requests carry the source institution code plus course code and grade only | unit test on the request builder; desk log |
| SR3 | Consent before any third-party contact (runtime card); the page's own policy fetch for recomputation also happens only after Allow for that origin | e2e network log |
| SR4 | The share preview equals the actual request | test |
| SR5 | No identity fields in sly_data allow rules; deny by default | network JSON check |
| SR6 | BYOK key only to the selected router; never logged | runtime behaviour plus desk log shows no Authorization header |
| SR7 | Upload validation: size, type, schema, text rendered via textContent only; no HTML or JS execution | security tests with malicious fixtures (script tags, formula injection `=cmd`, huge file, wrong types) |
| SR8 | Desk answers are untrusted: rendered as text, partner forms ignored (partner_rules), numbers taken only from recomputation | test with a hostile answer fixture |
| SR9 | Irreversible review request: runtime-owned confirmation; unknown outcome on error; no auto-retry | unit test |
| SR10 | CSP: default-src 'self'; connect-src self, partner origins and allowed LLM routers; frame-src partner origins; no inline scripts beyond what the runtime requires (verify) | header test |
| SR11 | No secrets in git: .gitignore for .env*, a pre-commit grep for key patterns | CI step |
| SR12 | Bridge share: `evaluate_transfer` is read only, returns only facts computed from public policy plus the caller's input, and may use callerOrigins "*" (it holds no private desk data); no shared writes with "*" | build output plus review |
