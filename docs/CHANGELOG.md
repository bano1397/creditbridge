# Changelog

## 22 December 2026

- Fixed: credits are shown only when the institution's own check ran. Before, a failed check could still show a total.
- Provider errors (rate limit, bad key, no connection) appear as plain advice instead of raw JSON.
- Policy files are requested a second time if the first request fails.
- Default free model changed to `nvidia/nemotron-3.5-lightning:free`, because the previous default was overloaded.
- The deploy script uses its own login and stops if the Cloudflare account is not the project's.
- First clean live run on the deployed sites with a free hosted model.

## 5 December 2026

- Deployed all four sites to Cloudflare Pages (free); official partner checks pass over HTTPS; browser and accessibility tests pass live.
- Desk answers: `evaluate_transfer` returns a ready-written `answer_text`; small-model fidelity went from 6/9 to 9/9.
- Accessibility: axe-core WCAG 2.1 A/AA checks on all four sites, no violations.
- Results: evidence drawer per course, ranking by credits kept, "ask the advisor" on each disagreement.
- Tests: spec section 6 negative tests; Playwright journey tests; integration, privacy and security tests.
- Direct linking: the Compare button calls each desk through the runtime's own `dispatchToolCall`, so the request comes from the page and a small model cannot skip or alter it.
- Local static server that applies `_headers` exactly like production.
- First working spike: transfer engine, Transfer Desk Kit, planner, official build and partner checks.
