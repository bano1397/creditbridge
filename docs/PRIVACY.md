# Privacy

Detailed model: [`architecture/privacy-model.md`](../architecture/privacy-model.md).

## What is shared, with whom, and when

| Data | Where it goes | When |
|---|---|---|
| Name, student ID, date of birth | nowhere; stays in the browser tab | never shared |
| Course titles | nowhere | never shared |
| Course codes and grades | each institution the student allows | only after "Allow" on that institution's consent card |
| Model key | the model provider the visitor chose | when the agents run |
| Policy files | fetched from each allowed institution | after consent |

The share preview and the request are produced by the same function (`requestText()`), so the preview is exactly what is sent. The planner also checks the request each desk actually received against the preview.

## What the sites store

- The sites are static. They have no database, no accounts, no analytics and no cookies of their own.
- The official runtime may store the visitor's key and model settings in the visitor's own browser, on the planner's origin only, until the visitor deletes them in the settings panel.
- Cloudflare, as host, keeps standard request logs. CreditBridge does not read or keep them.

## Evidence

- `tests/privacy/request.test.mjs`: the request, the transcript summary and the published files contain no identity fields.
- The local run on 5 December 2026: desk logs had no identity strings, no cookies and no Authorization headers, and the declined desk received no request.

## Demo data

The sample student ("Demo Student", ID WMC-000000) and every institution are fictional. Do not upload a real transcript to a public demo.
