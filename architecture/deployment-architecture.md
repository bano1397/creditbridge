# Deployment architecture
- Repo layout: `app/planner`, `app/desks/{aldermoor,brightwater,larchfield}`, `packages/transfer-engine`, `kit/`, `tests/`, `scripts/`.
- Each site folder is a deployable static root with `_headers` (CORS on agent files, CSP, cache).
- `npm run build` = sync engine → build_network for 4 sites → copy runtime check.
- Deploy each folder to its Cloudflare Pages project (4 projects). Production URLs go into allowed_peers, link_labels and tools before the final build.
- Rollback: `wrangler pages deployment list` → redeploy the previous one (or re-run a tagged commit).
- Smoke test after deploy: `npm run smoke:live` = curl headers + check_partner ×4 + Playwright happy path against the live URLs.
- Uptime: re-run smoke on 8 Jan, 11 Jan and 18 Jan 2027.
