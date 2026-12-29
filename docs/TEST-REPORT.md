# Test report

Run on 26 December 2026, macOS, Node v24.23.0, Playwright 1.65.2 (Chromium), against the local four-origin setup (`npm run serve`).

**Result: 80 of 80 passed, 0 failed** (55 Node tests, 25 browser tests).

**Live sites, 26 December: 24 of 24 browser tests passed** with `CB_ENV=prod` (19 journeys, 5 accessibility) after two fixes were published that day: early clicks are kept, and Connect with OpenRouter uses the tested free model. The full AI run below was done just before that deployment.

**After the bridge speed fix was published later on 26 December**, the live suite ran on an unstable connection: 17 of 24 passed and the 7 failures were all dropped connections (`ERR_QUIC_PROTOCOL_ERROR`) while opening a page. Repeated on a phone hotspot the same evening: 23 of 24 passed, and the one failure, again a dropped connection, passed when rerun. A desk's bridge became ready in 0.2 s (median of 16 live openings that connected), against 3.5 to 6.8 s before.

**After the "Try again" button was published the same evening**, on the hotspot: 22 of 25 live browser tests passed at first. The 3 failures were dropped connections while opening a page, and each passed when rerun (one needed two reruns). A full AI run then gave 57, 45 and 30, all matching, with 14 disagreements, in 35 seconds. The button was also used live with the real model after a simulated failure: only Larchfield was asked, and the other two answers stayed.

**Connect with OpenRouter, 27 December:** the full sign-in was completed on the live site. OpenRouter sent the browser back, the one-time code was removed from the address, and the new key was saved with the free model. A run with that key gave 57, 45 and 30, all matching, with 14 disagreements, in 38 seconds.

**29 December:** the official Stage 1 conformance script (`conformance/check_site.mjs`) passed on the planner and all three desks. It skipped its real model request, because no AI key was set. The 55 Node tests passed again (55 of 55).

Before the redesign, the 12 browser and accessibility tests of that time were also run against the live sites with `CB_ENV=prod`: 12 of 12 passed. The official `check_partner` returned OK for all three live desks.

After the redesign was published (22 December), `check_partner` again returned OK for all three live desks. On that day the live browser suite could not be completed, because the network reset Chrome's connections to `*.pages.dev`, including an address that is not ours. It passed in full on another network on 26 December (above).

## Every test that ran

- no WCAG A/AA violations on http://127.0.0.1:8080/
- no WCAG A/AA violations on http://localhost:8081/
- no WCAG A/AA violations on http://[::1]:8082/
- no WCAG A/AA violations on http://localhost:8083/
- no WCAG A/AA violations on http://127.0.0.1:8080/#recorded
- planner: sample transcript, desk choice and an identity-free share preview
- planner: a bad upload shows an error and keeps the page usable
- planner: mobile layout has no horizontal overflow
- desk aldermoor: renders its policy and runs the course check locally
- desk brightwater: renders its policy and runs the course check locally
- desk larchfield: renders its policy and runs the course check locally
- published agent files and policies carry CORS for other origins
- results: recomputed assessments, ranking, disagreements and the evidence drawer
- recorded result: labelled, contacts no institution, and clears before a live run
- without an AI model, Ask explains what to do and contacts nobody
- a CSV upload replaces the transcript
- Connect with OpenRouter uses the same free model as the network
- slow connection: a click on #hero-sample before the code loads still works
- slow connection: a click on #hero-recorded before the code loads still works
- official review: the dialog must be confirmed, and declining runs nothing
- a clause link opens the university's policy at that clause
- no sideways scrolling on a laptop, on every site
- no sideways scrolling on a tablet, on every site
- no sideways scrolling on a small phone, on every site
- aldermoor, brightwater, larchfield: the bridge page preloads and caches its whole script chain, but never the policy (3 tests)
- aldermoor: answer_text is built only from the policy result and starts with the totals line
- brightwater: answer_text is built only from the policy result and starts with the totals line
- larchfield: answer_text is built only from the policy result and starts with the totals line
- prepare lists only selected desks with the canonical request
- at most three institutions can be selected; unknown slugs ignored
- parseTotals reads desk lines, including model-reformatted ones
- no recompute without consent; mismatch detected and request tampering flagged
- a policy for a different institution is refused
- review request is simulated and needs an assessment first
- no credits are shown when the desk's own tool failed, even if its agent replied
- recorded run: labelled for the agent, matches the engine, and never mixes with live answers
- the request shared with institutions contains no identity fields
- the share preview and the request use one function
- the transcript summary given to agents omits the student's identity
- published files contain no transcript identity or secrets
- the unmodified planner network builds
- invalid network: unparseable HOCON is refused
- invalid network: a missing tool reference is refused
- denied origin: a partner outside allowed_peers is refused at build time
- denied origin: the runtime refuses any origin not in the closed peer list
- cycle: the runtime refuses a call already in the chain
- over budget: partner calls, repeat calls, agent calls and the deadline are enforced
- private data: no agent in creditbridge_planner may pass sly_data on or back
- private data: no agent in aldermoor_transfer_desk may pass sly_data on or back
- private data: no agent in brightwater_transfer_desk may pass sly_data on or back
- private data: no agent in larchfield_transfer_desk may pass sly_data on or back
- private data: the filter does pass a key when a network allows it, so the checks above can fail
- private data: traces keep the names of private fields but never the values
- malformed transcripts are refused without changing state
- long text fields are truncated and HTML is kept as plain text data
- CSV parsing: header check, formula-like cells stay inert strings, size limit
- normaliseCode handles case, spaces and dashes
- normaliseGrade maps letters to points and pass/fail
- demo transcript is 20 courses and 60 credits
- buildRequest round-trips through parseRequest
- parseRequest tolerates model reformatting and reports junk
- min grade rule: C- fails at Aldermoor (min C), passes at Brightwater (min C-)
- pass/fail rule differs by institution
- failed courses never transfer
- lab requirement: lecture-only physics is rejected at Aldermoor only
- unlisted course is uncertain, never guessed from its title
- unknown grade is uncertain
- duplicate course is assessed once
- credit cap is never exceeded and is cited
- every outcome with a clause cites a clause that exists, with its text
- demo fixture totals (regression)
- evaluation is deterministic
- disagreements found with each institution's reason; at least 3
- pathways ranked by credits then uncertainty
- verifyReported flags mismatches and accepts matches
- validatePolicy rejects malformed policies
- provider errors become plain advice without raw JSON

## Small-model answer fidelity

`node scripts/agent-fidelity.mjs llama3.2:latest 3` sends each desk agent's real instructions and a real tool result to a local 3-billion-parameter model (Ollama) and checks the answer.

| Version | Correct answers |
|---|---|
| Agent writes its own summary from the tool's JSON | 6 of 9 (Aldermoor dropped its totals line 3 times) |
| Agent relays the tool's pre-written `answer_text` | **9 of 9** |

"Correct" means the totals line is present and first, and the answer does not falsely claim the assessment failed.

## Manual end-to-end run (local, 5 December 2026)

Chrome, local four origins, Ollama `llama3.2:latest`:

- The consent card showed the exact request.
- Aldermoor and Brightwater were allowed, and Larchfield was declined.
- Aldermoor returned 30 credits and Brightwater 45; both were verified against their published policies.
- Larchfield was shown as "not asked", and its server log has no request after the decline.
- 9 disagreements were shown.
- The run took about 41 seconds including consent clicks.
- Desk server logs show 0 Authorization headers, 0 cookies and no identity strings.

## Live end-to-end runs (deployed sites, 22 December 2026)

Chrome, the four live sites, OpenRouter free models. Aldermoor and Brightwater allowed, Larchfield declined.

| Run | Model | Outcome |
|---|---|---|
| 1 | `google/gemma-4-31b-it:free` | Failed: HTTP 429, the free model was overloaded. The page showed raw JSON (fixed). |
| 2 | `nvidia/nemotron-3.5-lightning:free` | Failed: the test computer's internet connection was dropping, so the desk frames did not load. |
| 3 | same | Aldermoor correct. Brightwater's own tool failed on a dropped connection, but the page still showed 45 credits (bug B3, fixed). |
| 4, after deploying the fixes | same | **Clean run.** Aldermoor 30 credits and Brightwater 45, both matching their published policies. |

In run 4:

- 9 disagreements were shown.
- The browser made 0 requests to Larchfield's site.
- The comparison took about 32 seconds, from the first desk request to the last policy check, including the consent clicks.
- Asked why the institutions disagree about PHYS101, the advisor cited ALD-3.4, ALD-2.1 and BWT-1. All three match the published policies. It also said the result is preliminary.

This is one clean run, not a reliability measurement.

## Live end-to-end runs on the redesign (deployed sites, 26 December 2026)

Chrome, the four live sites, an OpenRouter key, all three institutions allowed.

| Run | Model | Outcome |
|---|---|---|
| 1 | `google/gemma-4-31b-it:free` (the runtime's own choice for Connect with OpenRouter) | Failed: HTTP 429, overloaded. The page showed plain advice and no credits. |
| 2 | `nvidia/nemotron-3.5-lightning:free` | **Clean run.** Larchfield 57, Brightwater 45, Aldermoor 30, all matching their published policies; 14 disagreements. About 51 seconds, including the consent clicks. |

Sent directly to OpenRouter, a short request to the first model was refused 3 of 3 times, and one to the second was answered 3 of 3 times at a reported cost of 0.

Asked why the three disagree about PHYS101, the advisor cited ALD-3.4, ALD-2.1, BWT-1 and LAR-A1. All four match the published policies. It also said the result is preliminary.

These are single runs, not a reliability measurement.

## Not yet run

- Repeated live runs to measure reliability.
