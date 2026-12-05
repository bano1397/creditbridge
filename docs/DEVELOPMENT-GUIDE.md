# Development guide

## Layout

| Path | What |
|---|---|
| `packages/transfer-engine/` | deterministic engine shared by desks and planner |
| `app/desk-template/` | the Transfer Desk Kit: one template for every desk |
| `app/planner/` | the student's site |
| `app/shared/base.css` | design tokens and shared components |
| `data/` | config (`desks.json`), policies, sample transcript and catalog (all fictional) |
| `scripts/sync.mjs` | fills templates into `dist/`, writes `_headers`, fails on any unreplaced placeholder |
| `scripts/build-all.mjs` | runs the official `build_network.mjs` for all four sites |
| `scripts/static-server.mjs`, `serve-all.mjs` | local server that applies `_headers` like production and logs requests without values |
| `scripts/deploy.mjs` | uploads to Cloudflare Pages |
| `scripts/agent-fidelity.mjs` | small-model answer test |
| `vendor/agentify-website/` | official runtime and scripts, unchanged |
| `tests/` | see [TESTING.md](TESTING.md) |

## Rules

- Never edit `vendor/`. If the runtime needs to behave differently, change our code around it.
- Never edit `dist/`; it is generated. Edit `app/` or `data/` and run `npm run build`.
- Numbers come from the engine only. Agents explain; they never compute totals.
- Render data with `textContent`.
- Keep the desk agent simple enough for a 3B model; run `scripts/agent-fidelity.mjs` after changing desk instructions.
- Commit only after `npm test` and `npm run check` pass.

## Adding a desk

See the [Transfer Desk Kit](TRANSFER-DESK-KIT.md). Add the origin to `data/desks.json`; the planner's `allowed_peers`, link labels and tools are generated from it.
