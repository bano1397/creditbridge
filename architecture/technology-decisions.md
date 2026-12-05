# Technology decisions (all free, verified 5 Dec 2026 unless marked)
| Area | Choice | Why | Free terms / note |
|---|---|---|---|
| Language/UI | Plain HTML, CSS, vanilla ES modules (no framework) | the official runtime is vanilla; no build step; smallest risk; fully static | free |
| Agent runtime | official `skills/agentify-website/runtime/` unchanged | conformance comes from the reference implementation | open licence (runtime/LICENSE.txt), credited |
| Network build/validation | official `build_network.mjs`, `check_partner.mjs`, `serve_site.mjs` | the closest thing to the official validator | Node 24 installed (needs 22+) |
| Engine | own pure ES module + node:test | deterministic, testable | free |
| Lint/format/types | ESLint, Prettier, TypeScript `--checkJs` (JSDoc) | static checks without a TS build | npm, free |
| E2E | Playwright (Chromium) | repeatable multi-origin journeys, network log assertions | free; about 150–300 MB download, OK with 13 GB free |
| Accessibility | @axe-core/playwright | automated contrast/ARIA checks | free |
| Hosting | **Cloudflare Pages**, 4 projects (4 origins on *.pages.dev) | separate origins needed for real cross-site consent; `_headers` support matches the skill docs; HTTPS | free plan, no card required (to re-verify at sign-up); fallback: Vercel (CLI installed) or Netlify |
| Deploy | `npx wrangler pages deploy` (Shehar Bano logs in herself) | scriptable | free |
| Source | GitHub public repo, bano1397 over SSH | required public repo, Apache-2.0 or MIT | SSH verified as bano1397. **Do not use `gh`: it is logged in as another account** |
| CI | GitHub Actions (public repo) | lint + unit + build --check on push | free for public repos |
| LLM dev testing | **Ollama local** (unlimited, offline) | small-model test; no cost | needs about 3–5 GB disk; check before pulling |
| LLM live/demo | OpenRouter `:free` models (CORS ✔) | the runtime has "Connect with OpenRouter" (no key copy) | 20 req/min, 50 req/day without credits; one Compare ≈ 10–20 requests (to measure) |
| LLM alternatives | Gemini API free tier (OpenAI-compat endpoint CORS ✔), Groq free (CORS ✔), Cerebras free (CORS ✔) | backups if OpenRouter limits bite | free tiers need an account and key that Shehar Bano creates; rate limits to verify |
| WebLLM | not in MVP | the runtime speaks HTTP to an OpenAI-compatible router; WebLLM would need a service-worker adapter; multi-GB download; 13 GB free disk | possible stretch only |
| Claude | not used by the app | Claude Max does not include API credits | — |
