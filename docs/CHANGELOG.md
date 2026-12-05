# Changelog

## 5 December 2026

- Deployed all four sites to Cloudflare Pages (free); official partner checks pass over HTTPS; browser and accessibility tests pass live.
- Desk answers: `evaluate_transfer` returns a ready-written `answer_text`; small-model fidelity went from 6/9 to 9/9.
- Accessibility: axe-core WCAG 2.1 A/AA checks on all four sites, no violations.
- Results: evidence drawer per course, ranking by credits kept, "ask the advisor" on each disagreement.
- Tests: spec section 6 negative tests; Playwright journey tests; integration, privacy and security tests.
- Direct linking: the Compare button calls each desk through the runtime's own `dispatchToolCall`, so the request comes from the page and a small model cannot skip or alter it.
- Local static server that applies `_headers` exactly like production.
- First working spike: transfer engine, Transfer Desk Kit, planner, official build and partner checks.
