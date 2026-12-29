# Project overview

**CreditBridge** is an entry for the Cognizant Open Agentic Web Challenge (Devpost, deadline 11 January 2027), built by Shehar Bano.

## In one sentence

A student's own site asks several universities' own agents, each on its own website and only with consent, how their courses would transfer, then checks every answer against the university's published policy and shows where the universities disagree.

## Who it is for

- **Students** moving between institutions, who today compare transfer rules by hand and often lose credit.
- **Institutions**, who can publish a transfer desk once (the [Transfer Desk Kit](TRANSFER-DESK-KIT.md)) and be callable by any planner, advisor or student tool, without sharing a database or signing an integration.
- **Advisors**, who need evidence they can point to (the clause), not a model's guess.

## What makes it an agentic web project, not a lookup table

| Property | How CreditBridge shows it |
|---|---|
| Independent agents on independent origins | Four sites on four origins. Each university publishes its own agent network and its own policy. |
| Consent before contact | The official runtime asks the student on a card before each institution is contacted. A declined institution is never contacted. |
| Grounded actions | Desk agents answer through their site's own read-only tools. The planner's agents use the planner's own actions. |
| Trust but verify | The planner recomputes each answer from the published policy and marks it verified or mismatched. |
| Disagreement with evidence | Every course where institutions differ is listed with each side's clause. |
| Safe writes | "Request official review" is marked irreversible, needs explicit confirmation, and is simulated. |
| Works on small free models | Numbers come from code; the agent relays a pre-written answer. Tested on a 3B local model. |

## Status (26 December 2026)

- All four sites are deployed on Cloudflare Pages (free plan) and pass the official build and partner checks.
- 80 automated tests pass locally (55 Node tests, 25 browser tests including accessibility). On the live sites, 22 of 25 passed first time; the other 3 had dropped connections and passed when rerun. See [TEST-REPORT.md](TEST-REPORT.md).
- A full journey with consent, two allowed institutions, one declined, verification and disagreements was run by hand on a local 3B model.
- The journey was also completed on the live sites with a free hosted model (NVIDIA Nemotron through OpenRouter), most recently on 26 December with all three institutions allowed. Limits are listed in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).
