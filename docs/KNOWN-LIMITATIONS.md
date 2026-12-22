# Known limitations

## Scope

- **Demonstration data.** All institutions, policies, courses and the student are fictional. Results are preliminary and are not transfer decisions.
- **One source institution.** Policies contain articulation tables for one fictional source college (Westmere Community College).
- **Course-code matching only.** The engine matches by course code and grade. It does not read syllabi; unlisted courses are marked "needs review".
- **Official review is simulated.** It returns a `DEMO-` reference and sends nothing.

## Runtime and models

- **A model is needed to compare.** The comparison runs each institution's agent, so the visitor must set up a model (a free local or hosted model works). Without one, the page explains this and the desk sites' own course checkers still work.
- **Explanation quality depends on the model.** Numbers are always from code. The advisor's explanation was correct in the live check on one course, but its quality has not been measured systematically.
- **Free-tier limits.** Free hosted models have daily and per-minute limits (for example OpenRouter free models: 50 requests a day without credit). One comparison uses several requests. A free model can also be overloaded (HTTP 429); the page then says so in plain words and the visitor can pick another free model.
- **An unstable connection can stop a desk's check.** The runtime may then offer to open the institution in its own window. If the desk's own check did not run, CreditBridge shows no credits for it and asks the visitor to try again.
- **Consent card text is short.** The runtime card shows the start of the request. The page shows the full request in the share preview above.
- **At most three institutions per comparison**, because the runtime allows 4 partner calls per message.

## Not yet verified

- A dedicated test that `sly_data` never reaches a desk (the runtime denies it by default, and we set no allow rules).
- The confirmation dialog for `request_official_review` in an automated test.

These are tracked in [`logs/outstanding-tasks.md`](../logs/outstanding-tasks.md).
