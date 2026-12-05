# Communication flow (one Compare)
1. The student presses Compare → the UI sends the chat message "Compare my transcript with Aldermoor, Brightwater, Larchfield".
2. The advisor calls `website_prepare_requests` → gets 3 canonical strings.
3. The advisor calls tool `aldermoor_transfer_desk` with its string → **runtime consent card** (label "Aldermoor University (fictional)", host, first 140 characters) → Allow.
4. The runtime GETs the desk manifest, network and links (CORS) → loads `bridge/action-bridge.html` in a hidden iframe on the desk origin → registers the shared reads.
5. The desk front agent → specialist → `website_evaluate_transfer` executes **in the desk's iframe on the desk origin** → structured result → cited summary text back to the planner.
6. The advisor calls `website_record_assessment` with the reported totals.
7. The page (after that origin's consent) GETs the desk's `policy.json` and recomputes with the engine → compares with the reported totals → dashboard + mismatch flags.
8. Repeat for the desks the student selected (max 3, within the runtime limit of 4 partners per message).
Failure paths: decline → "The user declined…" → card shows "Not asked"; fetch error → "Could not reach"; skip/budget → "Skipped"; malformed or mismatched → warning, recomputed numbers shown.
