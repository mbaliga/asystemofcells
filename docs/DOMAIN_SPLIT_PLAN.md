# Domain split plan: three sites, one house

> Status: **PLAN. Nothing in this document has been built.** Recorded 2026-12-08.
> Facts about this repo were read from the checkout on that date. Nothing was run: no build,
> no DNS change, no deploy. This repository is public, so prices are left out.

## 1. The decision

The house splits across three domains, by audience:

| Domain | Holds | Audience |
|---|---|---|
| `asystemofcells.com` | The house and the apps (home, product pages, About, FAQ, Contact, Fonts, Extensions) | People who search for an app by name |
| `asoc.tools` | Free online tools only, the Nooz web reader included (owner, 2026-12-21) | People who type or share a tool address |
| `asoc.works` | Architecture: work, practice, commission | Architecture clients |
| `prints.asoc.works` | Alloy Prints: slicer, quote, order | Print customers |

Why:

- **Short names go where addresses are typed.** Tools are passed on by word of mouth, so they get
  the short domain. App pages are reached by searching the app's name, and the hub apps
  (`fonebrew.app`, `animalcules.app`, `forts.world`) already have domains of their own, so
  `asystemofcells.com` needs no short alias.
- **Tools can be sunset on their own.** If `asoc.tools` does not earn its keep, it folds back
  into the main site (section 7) without touching the other two.
- **Prints stay off the asoc brand.** Alloy Prints sits on a subdomain under its own name and
  look, linked from the footer, and is not part of the shared bar.

A shared bar, **Apps / Work / Tools**, appears on all three sites. Each item links to that
site's home; the current site is weighted.

### To confirm with the owner

These were proposed in the planning conversation and are written into this plan. Change them
here if they are wrong.

1. Prints at `prints.asoc.works`, not alongside the architecture work on `asoc.works` itself.
2. The architecture calculators (sun, wind, vaastu, tropical) live on `asoc.tools` as a
   "for architects" group, linked from `asoc.works`.
3. Where the Cabinet (`/cabinet`) goes: stay on `.com`, move with prints, or neither. Open.
4. Whether `asoc.works` has been registered yet. `asoc.tools` is registered (Porkbun).

## 2. Where each current route goes

Routes are those in `apps/asoc-com` today.

| Today on `asystemofcells.com` | Target |
|---|---|
| `/`, `/{slug}`, `/about`, `/faq`, `/contact`, `/privacy`, `/terms` | stay |
| `/hyle-fonts`, `/extensions`, `/bocal`, `/nooz/read`, `/nooz/privacy` | stay |
| `/clackpad/layout-designer`, `/clackpad/extension-studio` | stay (they belong to an app) |
| `/tools`, `/tools/viewer`, `/tools/typewright` | `asoc.tools/`, `asoc.tools/viewer`, `asoc.tools/candlepunch` |
| `/tools/cells-logo.html`, `/tools/texture-background.html` | `asoc.tools/cells-logo`, `asoc.tools/texture-background` |
| `/architecture/tools/{sun,wind,vaastu,tropical}` | `asoc.tools/{sun,wind,vaastu,tropical}` |
| `/alloy`, `/alloy/{slicer,forge,draft}` | `asoc.tools/alloy`; Forge and Draft at `forge.asoc.tools`, `draft.asoc.tools` |
| `/architecture`, `/architecture/work/{slug}`, `/architecture/{key}`, `/architecture/commission` | `asoc.works/`, `asoc.works/work/{slug}`, `asoc.works/{key}`, `asoc.works/commission` |
| `/prints`, `/prints/slicer`, `/prints/{key}` | `prints.asoc.works/`, `/slicer`, `/{key}` |
| `/orders` | stays (one order-status page for every kind of order) |
| `/cabinet/*` | open (see 1.3) |

## 3. Phases

The site needs to go live soon, so the split is staged. Phase 1 makes the short domains useful
on day one without moving a single page.

### Phase 0: domains (owner, dashboards only)

1. Register `asoc.works` if not yet done.
2. Add `asoc.tools` and `asoc.works` to Cloudflare as sites. Point each domain's nameservers
   at Cloudflare from Porkbun.
3. In each zone add proxied placeholder records so Cloudflare has traffic to act on:
   `AAAA @ 100::` and `AAAA * 100::`.
4. Optional: turn on Email Routing for a short address that forwards to the existing inbox.

### Phase 1: redirects (owner, dashboards only)

One Redirect Rule per host. Type: dynamic, status **302 for now** (301 once Phase 3 is settled,
because browsers cache a 301 and Phase 3 changes these targets), preserve query string.

| When hostname is | Redirect to |
|---|---|
| `asoc.tools` | `concat("https://www.asystemofcells.com/tools", http.request.uri.path)` |
| `asoc.works` | `concat("https://www.asystemofcells.com/architecture", http.request.uri.path)` |
| `prints.asoc.works` | `concat("https://www.asystemofcells.com/prints", http.request.uri.path)` |

Targets use `www` because the site's canonical origin is `https://www.asystemofcells.com`
(`apps/asoc-com/astro.config.mjs`) and the bare domain redirects.

Check after the nameservers propagate: `asoc.tools/viewer` lands on `/tools/viewer/`, and
`asoc.works/commission` lands on `/architecture/commission/`.

Known gap in this phase: `asoc.tools/sun` goes to `/tools/sun`, which does not exist (the
calculator is at `/architecture/tools/sun`). Either add four redirects in `vercel.json`
(`/tools/{sun,wind,vaastu,tropical}` to `/architecture/tools/...`) or do not advertise those
short addresses until Phase 3.

### Phase 2: the shared bar (code, this repo)

1. Add one source of truth for the three origins, for example `packages/kit/src/domains.ts`:
   `apps`, `work`, `tools`, `prints`. During Phases 1 and 2 the values are the `.com` paths;
   Phase 3 changes the values and nothing else.
2. Add an `Apps / Work / Tools` bar component to `packages/kit` and render it from the base
   layout of every app. `HouseFooter.astro` no longer draws a wing switcher, so there is
   nothing to reconcile there; its `/tools` link should read from the same source.
3. Prints is not in the bar. It gets a footer link.

### Phase 3: promote each domain to its own site (code, this repo)

Follow the pattern the repo already uses for `.dev` and `fonebrew.app` (README, "Deploying the
second and third sites"): one app per site in `apps/`, one hosting project per app pointed at
this repo, shared `packages/kit`.

1. Create `apps/asoc-tools` and `apps/asoc-works` (and `apps/alloy-prints` if prints moves in
   this phase). Add root scripts `dev:tools`, `build:tools` and so on.
2. Move the pages per section 2. Static generators move from `apps/asoc-com/public/tools/` to
   the new app's `public/`.
3. On `.com`, add permanent redirects from every moved path to its new address (in
   `vercel.json`, or its equivalent after the hosting move). Old links and search results keep
   working.
4. Set `site` in each new app's Astro config, so canonical tags and sitemaps name the new
   origin. Add `robots.txt` and a sitemap per site.
5. Replace the Phase 1 redirect rules with the real sites. Keep `www` variants redirecting to
   the bare short domains.
6. Update the values in the domains source of truth.

Do Phase 3 one domain at a time, tools first: it is the one with the reason to be short.

Cutover order matters: the new site must be live on its domain before `.com` starts redirecting
to it, or the two bounce forever. The build instructions, the link rules and the cutover runbook
are in `docs/DOMAIN_SPLIT_HANDOFF.md`.

## 4. What breaks if it is moved carelessly

These are the parts that depend on the origin. Each needs a decision before its page moves.

- **The Counter backend.** `api/counter` is a set of functions on the `.com` project, with
  same-origin CORS (`api/counter/_handler.js`) and `SITE_URL` defaulting to
  `https://asystemofcells.com` (`api/counter/_ctx.js`). The commission form and the print and
  cart checkouts post to it. Once those pages live on another domain they are cross-origin.
  Decision: allow the new origins explicitly, from one list shared with the link registry.
  An allow-list does not depend on the host; a proxy would.
- **Storage uploads.** The R2 bucket's CORS allows `PUT` from `https://asystemofcells.com`
  (`docs/handoff/GO-LIVE.md`, step 4). Add the origin that serves the slicer.
- **Payment and mail.** The Razorpay webhook URL stays on `www.asystemofcells.com`; do not move
  it. `/orders` stays on `.com`, so `SITE_URL` and the order-status links do not change.
  `MAIL_FROM` stays on the verified domain unless a new one is verified.
- **Saved state is per origin.** Anything a tool keeps in `localStorage` or IndexedDB on
  `.com` (generator settings, the cart) does not follow the page to a new domain. Acceptable
  before launch; worth a line in release notes after.
- **The analytics boundary.** The rule in the README holds on every site: pages that describe
  the house may be counted, pages where someone makes, reads or runs something are not.
  `asoc.tools` is almost entirely the second kind, so treat it like `fonebrew.app`: do not
  import the analytics module in that app at all. A visitor count, if wanted, comes from the
  host's edge logs, not from a script.
- **Search ranking does not carry across domains.** Links earned by a tool lift `asoc.tools`
  only. Every tool page carries a visible "made by A System of Cells" link to the house, and
  the three sites link to each other through the shared bar.
- **The hosting move.** The migration from Vercel to Cloudflare is planned separately. The
  Phase 1 rules do not depend on where `.com` is hosted. Phase 3 is cheaper after the move,
  since each new site is then created once, on the final host.

## 5. Order of work

1. Phase 0 and Phase 1 (dashboards, about ten minutes plus propagation).
2. Phase 2 (one small PR).
3. Hosting migration, as already planned.
4. Phase 3 for `asoc.tools`.
5. Phase 3 for `asoc.works`, then prints.

## 6. Done means

- Typing `asoc.tools` or `asoc.works` on a phone reaches the right section, with HTTPS.
- A deep link on a short domain keeps its path.
- All three sites show the same bar and it never leads to a dead page.
- After Phase 3: every old `.com` path for a moved page redirects, each page's canonical tag
  names its own domain, and a form on a moved page still reaches the Counter.

## 7. Sunsetting `asoc.tools`

If the tools site is retired: move its pages back under `/tools` on `.com`, point the
`asoc.tools` redirect rule at `https://www.asystemofcells.com/tools` again, and keep renewing
the domain. A lapsed domain can be re-registered by someone else, and every shared link and
printed address would then lead there.

## Progress log

- 2026-12-08: plan recorded. `asoc.tools` registered. Nothing else done.
- 2026-12-08: build handoff written (`docs/DOMAIN_SPLIT_HANDOFF.md`). Nothing built.
- 2026-12-21: owner moved the Nooz web reader to `asoc.tools` and asked for tools first, then `asoc.works`
  and the house together. Built `packages/sites` (registry, `link()`, redirects), the shared bar and footer
  in `packages/kit`, and `apps/asoc-tools` as its own Cloudflare Worker (branch `claude/asoc-tools`, stacked
  on the Cloudflare move). The house is unchanged and still serves its own copies until cutover.
