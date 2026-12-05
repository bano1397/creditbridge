# Data flow and classification
| Data | Created | Stored | Leaves the browser? | To whom |
|---|---|---|---|---|
| Student name, ID | sample/upload | page memory | **never** | — |
| Course codes + grades | transcript | page memory | yes, after consent | the chosen desk's network (runs locally) and the visitor's LLM router (as prompt text) |
| Course titles/descriptions | transcript/catalog | page | to the LLM router only if the agent reads them | router |
| BYOK key | settings | localStorage (runtime) | only to the selected router | router |
| Policy files | desk sites | public | n/a (public GET) | — |
| Assessments | computed | page memory | no | — |
| Review request | student confirms | page memory (simulated) | no (demo) | — |
Honest note: the LLM provider the visitor chooses receives the chat and whatever page data the agent reads (this is how BYOK works). The UI says so; we do not claim "nothing leaves your browser".
