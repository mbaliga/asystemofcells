# Hosting asystemofcells.com on Cloudflare

`asystemofcells.com` is deployed to **Cloudflare Workers static assets**, which Cloudflare's docs recommend for new sites in place of Pages. The site moved here from Vercel on 23 December 2026. Vercel no longer builds this repo (`git.deploymentEnabled` in `vercel.json`); its last build is kept as a way back.

## How the address reaches it

- `www.asystemofcells.com/*` is a Workers **route** on the `asystemofcells.com` zone, pointing at the Worker `asystemofcells`. The route answers before any DNS origin is asked, so no DNS record was changed for the move. Removing the route sends `www` back to whatever its DNS record points at.
- `asystemofcells.com/*` is a redirect rule (308) to `https://www.asystemofcells.com/*`, path and query kept, as before.
- `forge.asystemofcells.com` and mail are not part of either.
- The route and the rule live in Cloudflare, not in `wrangler.jsonc`, so a deploy never touches them.

## What runs where

| Piece | Where | Notes |
|---|---|---|
| The site (Astro, `apps/asoc-com/dist`) | Workers static assets | Free and unlimited. `apps/asoc-com/public/_redirects` and `_headers` are `vercel.json`'s redirects and headers. |
| Alloy Forge at `/alloy/forge/` | same assets | Built at deploy time from the commit in `forge.ref`, as before. Largest file `occt/replicad_single.wasm` is 22.9 MB; the cap is 25 MiB. |
| Counter, `/api/counter/*` | `workers/asoc` | `api/counter/` is reused unchanged behind a Request/Response shim (`workers/asoc/core.js`). |
| `/api/feed`, `/api/article` | `workers/asoc/proxy.js` | Fetch and stream only. Article extraction now runs in the reader (`nooz/read/js/extract.js`, Readability 0.5.0). |
| Daily rebuild | Cron Trigger `17 3 * * *` | What the Vercel cron did, same time. |
| Model files | R2 through presigned URLs | Unchanged: Counter already used R2 (`STORAGE_*`). No Vercel Blob was ever used. |

## The free-plan limits and what was done about them

Workers Free: 10 ms CPU and 50 subrequests per invocation, 100,000 requests a day for the whole account (static files do not count).

- **Subrequests.** The GitHub ledger costs one request per file. Customer paths (place an order, status, webhook, accept) cost under 30 (`worker.test.js` counts them). The two owner routes that touch every order, `owner/orders` and `owner/rebuild`, run as **slices** of at most about 30 ledger requests each (`STEP_BUDGET` in `_service.js`). The outer request calls a loopback into the same Worker (`ctx.exports.Slice`) until the work is done, then answers exactly what Vercel answered, so the Android app is unchanged. One request may cause at most 32 invocations, so the sweep covers roughly 900 orders (about 90 if every one expires in the same pass). Past that it answers 503 `too_large` rather than doing half the work. To lift that ceiling without a paid plan, see "Order storage" below.
- **CPU.** Nothing parses HTML or loops over data. The article proxy streams the page; the browser extracts.
- **Daily quota.** `/api/feed` and `/api/article` accept same-origin requests only (`Sec-Fetch-Site`, `Origin` or `Referer`), because each call is a Worker request. This stops casual hotlinking, not a determined caller who forges headers. If it ever matters, add a rate-limiting rule in Cloudflare (Security > WAF) for `/api/feed` and `/api/article`.

## Order storage: GitHub (default) or D1

Counter keeps every order as a file in a ledger. Two backends run on Cloudflare, and the choice is one variable.

| | GitHub repo (`LEDGER_PROVIDER=github`, default) | D1 (`LEDGER_PROVIDER=d1`) |
|---|---|---|
| Cost | Free | Free (5 million rows read and 100,000 written a day, 5 GB) |
| Owner list and daily rebuild | Sliced, about 900 orders per sweep | Sliced, about 9,000 orders per sweep (D1 calls count against the 1,000 Cloudflare-service calls per invocation, not the 50 external ones) |
| Seeing the orders | Browse, diff and restore them on GitHub; every write is a commit | SQL only (`wrangler d1 execute`, or the D1 console in the dashboard); D1 Time Travel restores the last 7 days |
| Secrets | `LEDGER_REPO`, `LEDGER_TOKEN` | None, it is a binding |
| Over the daily quota | n/a | Queries fail until 00:00 UTC, so orders fail too. At shop scale that is far away. |

Both pass the same tests (`api/counter/__tests__/ledger-d1.test.js` runs the D1 one on SQLite, which is what D1 is). With D1 the rebuild also stops a slice after 5 expiries (`D1_MAX_ACTIONS`), because expiring an order calls Razorpay, R2 and ntfy, which are external.

To switch to D1:

1. `npx wrangler d1 create asoc-counter`, and put the id it prints into the commented `d1_databases` block in `wrangler.jsonc` (binding `LEDGER_DB`).
2. If there are orders already: clone the ledger repo, `node scripts/ledger-to-d1.mjs <clone> > ledger.sql`, then `npx wrangler d1 execute asoc-counter --remote --file ledger.sql`. The script only writes SQL; nothing is sent until you run the second command.
3. Set `LEDGER_PROVIDER=d1` and remove `LEDGER_REPO` and `LEDGER_TOKEN`. Deploy. The table is created on first use.

To go back, set `LEDGER_PROVIDER=github` again. Orders written to D1 in the meantime stay in D1 and are not copied back.

## Page counter

Cloudflare Web Analytics adds its script to pages of this zone by itself, and leaves out visitors from the EU. A **configuration rule** in Cloudflare (Rules > Configuration Rules, "No page counter except on the pages the privacy page names") switches it off everywhere, `forge.asystemofcells.com` included, except on a list of paths: the pages the privacy page says are counted.

- A new page is **not** counted until its path is added to that rule. If a page of a new kind is added, update the privacy page first.
- `BaseLayout.astro` can also add the script when the build has `PUBLIC_CF_WEB_ANALYTICS_TOKEN`. Leave that unset: with both, pages would be counted twice.
- Keep the rule's first condition, which leaves out paths under `/cdn-cgi/`. The counter reports to `/cdn-cgi/rum`, so without it nothing is counted on any page.
- To see what is counted, look at Web Analytics in the dashboard, by path. A script's request never gets the counter, only real browsers do.

## Build

Workers Builds: build command `pnpm install --frozen-lockfile && pnpm run build`, deploy command `npx wrangler@4 deploy --config wrangler.jsonc && sleep 10 && node scripts/check-live.mjs https://www.asystemofcells.com`, Node 22 (build variable `NODE_VERSION=22`). The build clones `mbaliga/Alloy` (public) at the commit in `forge.ref`. A build of `main` counts as production (placeholders hidden) via `WORKERS_CI_BRANCH`; set `ASOC_PRODUCTION=1` or `0` to force it.

`scripts/check-live.mjs` asks the served site for every built file, every redirect, the 404 page and the `/api/` helpers. A build marked failed at that last step has already been published: read the lines that start with `WRONG:`.

## Local

```bash
pnpm install
pnpm run build
npx wrangler dev --test-scheduled --env-file dev.vars   # dev.vars: NODE_ENV=development, COUNTER_OWNER_TOKEN=...
```
`pnpm test` runs the Worker tests with the Counter tests.
