# Non-functional requirements
| ID | Requirement | Measure |
|---|---|---|
| NFR1 Cost | Zero cost to build, test and host | No paid plan, card or trial anywhere; every service is listed in technology-decisions.md with its free terms |
| NFR2 Conformance | Passes the official checks | build --check and check_partner exit 0 on the live sites |
| NFR3 Small models | The core journey works on a small model | e2e passes with Ollama gemma4:e4b (or the closest available) plus one free hosted model |
| NFR4 Performance | Comparing 3 institutions finishes within the runtime's 90 s budget | Measured in e2e and reported, not assumed |
| NFR5 Accessibility | WCAG 2.2 AA contrast, keyboard operable, focus visible, ARIA on the matrix | Automated axe-core check (free) plus manual keyboard pass |
| NFR6 Responsive | Usable at 390 px and 1440 px | Screenshots at both sizes, no horizontal scroll |
| NFR7 Reliability | Works with any desk down; never shows invented results | Fault-injection tests |
| NFR8 Privacy | The transcript stays in the browser; only codes and grades leave, after consent | Privacy tests and logged desk requests |
| NFR9 Security | No secrets in the repo; strict CSP; no third-party scripts or CDNs | gitleaks-style grep plus a header check |
| NFR10 Maintainability | Plain ES modules, no framework, one engine shared via the kit | Lint, format and typecheck (tsc --checkJs) pass |
| NFR11 Availability | Live until at least 19 Jan 2027 06:00 PKT | Free static hosting with no expiry; checked on the final day |
| NFR12 Honesty | Every number in the UI, docs and video is measured or fixture-defined and labelled | Review checklist before submission |
