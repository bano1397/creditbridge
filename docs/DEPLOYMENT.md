# Deployment

CreditBridge is four static sites on four origins, hosted on **Cloudflare Pages, free plan** (no card needed). Classic Pages projects are used, not Workers.

| Project | Folder | URL |
|---|---|---|
| creditbridge-planner | `dist/planner` | https://creditbridge-planner.pages.dev |
| aldermoor-transfer-desk | `dist/desks/aldermoor` | https://aldermoor-transfer-desk.pages.dev |
| brightwater-transfer-desk | `dist/desks/brightwater` | https://brightwater-transfer-desk.pages.dev |
| larchfield-transfer-desk | `dist/desks/larchfield` | https://larchfield-transfer-desk.pages.dev |

## First time

1. Create a free Cloudflare account.
2. Log in with only the permissions Pages needs:

   ```bash
   XDG_CONFIG_HOME=~/.config/creditbridge npx wrangler login --scopes account:read user:read pages:write
   ```
3. Create the projects. `--force` keeps them as classic Pages projects:

   ```bash
   XDG_CONFIG_HOME=~/.config/creditbridge npx wrangler pages project create creditbridge-planner --production-branch main --force
   ```

   Repeat for each desk.

The separate `XDG_CONFIG_HOME` keeps this login apart from other Cloudflare logins on the same computer. `scripts/deploy.mjs` uses it, and stops if the login is not the project's account.

## Every deploy

```bash
npm run deploy
```

This builds with the production origins from `data/desks.json` (`--env prod`), runs the official network build and check, and uploads each folder with `wrangler pages deploy`. Afterwards run `npm run build` again to restore the local build.

## Checks after deploying

```bash
node vendor/agentify-website/scripts/check_partner.mjs https://aldermoor-transfer-desk.pages.dev/aldermoor_transfer_desk --origin https://creditbridge-planner.pages.dev
CB_ENV=prod npm run test:e2e
```

Last run on 5 December 2026:
- `check_partner` returned OK for all three desks and for the planner.
- 12 of 12 browser tests passed live.
- The one warning is that Pages serves `/bridge/action-bridge.html` as `/bridge/action-bridge`. The runtime follows that redirect.

## Another free host

Any static host with HTTPS that serves `_headers` (or equivalent CORS headers) and gives each site its own origin will work. Separate origins matter: GitHub Pages project sites share one origin and do not fit.
