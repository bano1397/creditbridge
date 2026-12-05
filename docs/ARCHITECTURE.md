# Architecture

Detailed documents are in [`architecture/`](../architecture/): system, agent network, communication flow, data flow, privacy model, threat model, technology decisions and deployment.

## Components

```
                         student's browser
 ┌──────────────────────────────────────────────────────────────┐
 │  creditbridge-planner.pages.dev                               │
 │   page (transcript, preview, results)   official runtime      │
 │   Planner class  ◄── trace events ───   creditbridge_advisor  │
 │   recompute + verify                    transcript_analyst    │
 └───────────┬──────────────────────────────────┬───────────────┘
   fetch policy.json (after consent)     load partner network (after consent)
             │                                   │
 ┌───────────▼───────────┐  ┌───────────────────▼─┐  ┌─────────────────────┐
 │ aldermoor-transfer-   │  │ brightwater-...     │  │ larchfield-...      │
 │ desk.pages.dev        │  │                     │  │                     │
 │  policy.json          │  │  same kit           │  │  same kit           │
 │  desk network (1 agent)│ │                     │  │                     │
 │  bridge: read-only    │  │                     │  │                     │
 │  evaluate_transfer    │  │                     │  │                     │
 └───────────────────────┘  └─────────────────────┘  └─────────────────────┘
```

- **Transfer engine** (`packages/transfer-engine/engine.js`): pure functions. `evaluate`, `findDisagreements`, `rankPathways`, `verifyReported`. Shared by desks and planner, so both compute the same thing.
- **Desk** (`app/desk-template/`, built per institution): a static site, a one-agent network, and two read-only tools exposed to other origins through the official bridge.
- **Planner** (`app/planner/`): the student's site. Two agents: `creditbridge_advisor` (front) and `transcript_analyst`. Site actions: `get_transcript_summary`, `prepare_requests`, `get_comparison`, `request_official_review` (irreversible, simulated).
- **Official runtime** (`vendor/agentify-website/runtime/`): network validation, agent loop, consent cards, BYOK, limits. Copied unchanged.

## One comparison, step by step

1. The student presses **Ask N institutions**. The page builds one canonical request string (`Assess transfer from WMC: CS110 A, ...`) from the transcript. The same function produces the preview the student sees.
2. The planner calls each chosen desk through the runtime's own `dispatchToolCall`, in parallel, using a fresh budget. This is user-initiated direct linking (spec section 1.1): the request comes from the page, not from a model.
3. The runtime shows a consent card per institution. Declined: nothing is sent and the page says so.
4. Allowed: the runtime loads the desk's network from the desk's origin and runs it in the student's browser, on the student's model and key. The desk's tool runs on the desk's origin in a hidden bridge frame and returns `answer_text` plus totals.
5. The planner reads trace events: the request actually sent and the totals reported by the desk's tool and agent.
6. The planner fetches the desk's `policy.json`, recomputes with the shared engine, compares, and shows **verified** or **mismatch** (including a check that the sent request equals the preview).
7. The comparison (ranking, disagreements, matrix, evidence) is drawn from the recomputation, never from model text.

## Key decisions

| Decision | Reason |
|---|---|
| Four origins, not one | Shows real cross-origin interoperation and consent, and how an institution would own its desk. |
| Deterministic engine, model only for language | Small free models make number errors. Results must be checkable. |
| Direct linking from the button | A 3B model sometimes skipped the tool calls and invented results. Driving the call from the page fixes that and keeps the consent card. |
| Pre-written `answer_text` | Raised small-model fidelity from 6/9 to 9/9 in our test. |
| Static hosting | Free, simple, no server to secure. |
