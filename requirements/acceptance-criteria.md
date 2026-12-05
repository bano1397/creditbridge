# Acceptance criteria: key scenarios (Given / When / Then)
AC1 Happy path. Given the demo transcript and 3 institutions selected, when the student presses Compare and allows 3 consent cards, then 3 assessments appear within the runtime's limits, every figure equals the engine fixture, and each course has a cited clause.
AC2 Decline. Given 3 selected, when the student declines institution B, then no request reaches B's origin, B shows "Not asked: you declined", and A and C still show results.
AC3 Desk offline. Given C's site is unreachable, then C shows "Could not reach (site offline or blocked)" and no figures are invented for C.
AC4 Agent mismatch. Given a desk agent reports a total different from the recomputation, then the dashboard shows the recomputed total and a visible mismatch warning naming the course(s).
AC5 Privacy. Given any run, then requests to desk origins contain no student name, ID, birth date or BYOK key (checked in the desk server log).
AC6 Review request. Given results, when the student requests review at A, then a dialog shows the destination, the courses and a "simulated" label; Cancel → nothing; Confirm → reference "DEMO-…"; repeating does not auto-resend.
AC7 Uncertain. Given a course absent from the equivalency table, then it is "Needs manual review" at that institution, with the reason "no published equivalency".
AC8 Invalid upload. Given a malformed CSV, then an error names the line and field, and the current transcript is unchanged.
AC9 Conformance. Given the live URLs, then build --check (4 sites) and check_partner (3 desks from the planner origin plus the planner itself with no origin) exit 0.
AC10 Small model. Given Ollama with a small model, then AC1 passes (the run log is saved as evidence).
