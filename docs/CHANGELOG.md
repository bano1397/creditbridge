# Changelog

## 26 December 2026

- New: when a university fails, the page says so at once and offers "Try again" for that university only. The other answers stay, and a new permission card is shown. Before, the failure appeared only when every university had finished. One new test covers this.
- Fixed: on a slow connection a university's check could miss the runtime's 10-second limit, because its scripts loaded one after another. They are now preloaded together and kept for 10 minutes. Policies are still always fetched fresh. The official runtime files are unchanged.
- Fixed: on a slow connection, a click on "Try the sample transcript" or "See a recorded result" before the page's code had loaded was lost. The click is now kept and runs when the page is ready. Page modules are also preloaded. Two new tests cover this.
- Fixed: "Connect with OpenRouter" now uses the network's own free model. The runtime's built-in choice was overloaded in every live check. The official runtime files are unchanged; the page sets the model before loading them.

## 22 December 2026, redesign

- New design system for all four sites: navy, yellow and white tokens, Newsreader and Public Sans (both SIL OFL, self-hosted), one set of buttons, forms, tables and states.
- Planner: new first screen with a credit bridge drawn from engine results, transcript grouped by term, drag and drop upload, a three-stage progress track per university, side-by-side disagreements with the exact clause, a filterable decision table and an evidence side panel.
- Recorded result: a visitor without an AI key can open the facts of the 22 December live run. It is labelled as recorded, contacts no institution, and clears before a live run. The build fails if its totals stop matching the engine.
- The three universities now look like three different organisations. Their rules appear on the first screen and the example assessment is shown on load.
- Evidence links open the university's own policy page at the cited clause.
- Fixed: the desk form now accepts plain codes and grades ("CS110 A, PE105 A"). Before, it returned an error, and the old browser test did not notice.
- Tests: private data (`sly_data`) isolation, the official review dialog, the recorded result, the no-key path, CSV upload, clause links, and laptop, tablet and small phone widths.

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
