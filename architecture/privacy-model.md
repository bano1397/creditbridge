# Privacy model
Principles: minimise, preview, consent, verify, be honest about limits.
- **Identity never leaves**: the request builder takes only `{code, grade}` plus the source institution code. It is unit-tested against a transcript containing a name, ID and DOB.
- **Preview equals payload**: the same function produces the preview and the request; a test asserts equality.
- **Consent per origin**: the runtime card (spec 3.2). "Always allow" is scoped to that host until reload (runtime behaviour, documented).
- **Peers get request text only**: no chat history, no sly_data (runtime + spec 3.2).
- **Limits we document, not hide**: the card shows 140 of about 180 characters; the visitor's LLM provider sees prompts; free providers may retain prompts (OpenRouter docs); other JavaScript on the origin could read a BYOK key, so we use no third-party scripts plus a CSP.
