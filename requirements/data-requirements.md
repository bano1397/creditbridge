# Data requirements
All institutions and students are **fictional**, labelled as such in the UI, files and video. Policy rules are modelled on common published practice (equivalency tables, minimum grades, credit caps, recency limits, lab requirements, residency rules) without copying or attributing any real institution's decisions.

| Dataset | Where | Public? | Contents |
|---|---|---|---|
| Source catalog: Westmere Community College (fictional) | its own static path or origin | public | 20+ courses: code, title, credits, description, has_lab, level |
| Demo transcript | planner, local only | private (demo) | Name "Demo Student", ID, completed term per course, grade |
| Policy per desk ×3 | `policy.json` on each desk origin | public, CORS | Clauses (id, text), equivalency table (source code → local code or elective), min grade, max transfer credits, recency years, lab rule, non-transferable list, residency note |
| Assessment output | computed in the browser | private | per course: outcome (recognised / elective / not recognised / uncertain), local equivalent, credits granted, clause IDs, reason |

Designed disagreements (fixture): differences in min grade (C vs C-), the lab requirement for science courses, recency for computing courses, elective vs direct equivalency, and caps that bind at one institution only.
Transcript schema (upload): JSON `{courses:[{code,title,credits,grade,term,description?}]}` or CSV with the same headers. Max 60 rows, max 200 KB.
