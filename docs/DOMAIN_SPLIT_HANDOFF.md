# Handoff: restructure the house into three domains

Companion to `docs/DOMAIN_SPLIT_PLAN.md`. The plan says what and why; this says how.
Written 2026-12-08 from a read of the checkout. Nothing here has been built.

## Driver prompt

Copy everything in this block into Claude Code, started in the `asystemofcells` repo. Run with
Sonnet as the orchestrator.

```
You are splitting asystemofcells.com into three sites that behave as one house. Read
docs/DOMAIN_SPLIT_PLAN.md, then docs/DOMAIN_SPLIT_HANDOFF.md in full, then README.md (the
analytics boundary section is binding). Then read the code those documents name before you
change it.

Work as phases S1 to S6 in order, one PR per phase, and keep main deployable after every merge.
S1 to S3 change no URL and you may merge them yourself once CI is green. S4, S5 and S6 each move
a section to its own domain: open the PR, write the owner's cutover runbook into the PR
description, and STOP. Do not merge a cutover PR. The owner merges it at step 5 of the runbook
in section 7; merging early creates a redirect loop.

Use Sonnet for the work. Spawn one Opus subagent, once, before opening the S1 PR, to review
packages/sites (the registry, link(), the redirect generator and its tests) for exactly two
things: a route that can resolve to a different address in two places, and any state of the
registry that can emit a redirect loop. Wait for it. Do not spawn Opus for anything else.

Standing constraints: no new frameworks; no page moves without its redirect and its test; no
hardcoded link from one site into another, ever (section 3); the analytics boundary holds on
every site (section 6). Do not invent content: sections with no real entries keep their honest
empty state. Do not stop between S1, S2 and S3 to ask whether to continue. Stop only at a
cutover PR, or on a decision that cannot be undone and could reasonably go either way, and say
which it is.
```

## 1. Target

| Site key | Origin | App in this repo | Holds |
|---|---|---|---|
| `house` | `https://www.asystemofcells.com` | `apps/asoc-com` (exists) | Home, product pages, About, FAQ, Contact, Privacy, Terms, Fonts, Extensions, Cabinet, Orders, the Nooz reader, the Clackpad web tools, `api/` |
| `tools` | `https://asoc.tools` | `apps/asoc-tools` (new) | Every free online tool, including the four architecture calculators and the Alloy pages |
| `work` | `https://asoc.works` | `apps/asoc-works` (new) | Architecture: index, work, practice pages, commission |
| `prints` | `https://prints.asoc.works` | `apps/alloy-prints` (new) | Alloy Prints: index, slicer, item pages |

Decisions taken for this handoff, so that work is not blocked. Each is one line in the registry
and cheap to change:

- The Cabinet stays on the house. It is not in the shared bar; it is reached from the home
  page as it is today.
- `/orders` stays on the house for every kind of order. It is a transactional page reached from
  an emailed link, and leaving it there means `SITE_URL`, the mail templates and the Razorpay
  webhook do not change.
- `/alloy/*` moves to `asoc.tools/alloy/*` intact, including the fetched Forge bundle and its
  `noindex` header. Hosting Forge and Draft at `forge.asoc.tools` and `draft.asoc.tools` is a
  later, separate step and is out of scope here.
- `asystemofcells.dev` and `fonebrew.app` are not part of this work. Do not add the shared bar
  to them.

`.com` and the short domains differ in one way that matters everywhere: the house is served
from `www`, the short domains from the bare name. Take origins from the registry and never
type one.

## 2. Route table

`legacy` is the path on the house today. `path` is the path on the site's own domain. All sites
use `trailingSlash: 'always'`.

| Route id | Site | `path` | `legacy` |
|---|---|---|---|
| `tools.home` | tools | `/` | `/tools/` |
| `tools.viewer` | tools | `/viewer/` | `/tools/viewer/` |
| `tools.candlepunch` | tools | `/candlepunch/` | `/tools/typewright/` |
| `tools.cells-logo` | tools | `/cells-logo.html` | `/tools/cells-logo.html` |
| `tools.texture-background` | tools | `/texture-background.html` | `/tools/texture-background.html` |
| `tools.architects` | tools | `/architects/` | `/architecture/tools/` |
| `tools.sun` | tools | `/sun/` | `/architecture/tools/sun/` |
| `tools.wind` | tools | `/wind/` | `/architecture/tools/wind/` |
| `tools.vaastu` | tools | `/vaastu/` | `/architecture/tools/vaastu/` |
| `tools.tropical` | tools | `/tropical/` | `/architecture/tools/tropical/` |
| `tools.alloy` | tools | `/alloy/` | `/alloy/` |
| `tools.alloy.{tool}` | tools | `/alloy/{tool}/` | `/alloy/{tool}/` |
| `work.home` | work | `/` | `/architecture/` |
| `work.project.{slug}` | work | `/work/{slug}/` | `/architecture/work/{slug}/` |
| `work.page.{key}` | work | `/{key}/` | `/architecture/{key}/` |
| `work.commission` | work | `/commission/` | `/architecture/commission/` |
| `prints.home` | prints | `/` | `/prints/` |
| `prints.slicer` | prints | `/slicer/` | `/prints/slicer/` |
| `prints.item.{key}` | prints | `/{key}/` | `/prints/{key}/` |

Keep the static generators as `.html` files at their new paths: they are static on purpose
(README, analytics boundary). The existing short redirects in `vercel.json` (`/alloy-slicer`,
`/alloy-forge`, `/alloy-draft`) must end at the new addresses in one hop, not two.

Read `apps/asoc-com/src/pages` before trusting this table. If a route exists there and not
here, add it to the registry and to this table in the same PR.

## 3. Interlinking: the rules

This is the part to get right. Three sites that link to each other by hand drift apart within
weeks. Everything below follows from one rule: **a link is a route id, never a string.**

### 3.1 One registry

Create `packages/sites` (`@asoc/sites`), plain ES modules, no dependencies, importable from
Astro frontmatter, from client scripts, from `api/` and from Node scripts.

- `sites.js`: the four sites. For each: `key`, `origin`, `label`, `app`, and `mode`, which is
  `'folded'` or `'split'`. All start `'folded'`.
- `routes.js`: the table in section 2 as data, with `{param}` patterns.
- `link(id, params?, { from })`: returns the address of a route as seen from site `from`.
  - Target site `folded`: the address is the house origin plus `legacy`.
  - Target site `split`: the address is the target's origin plus `path`.
  - If the result is on the same origin as `from`, return the path only. Otherwise return the
    absolute URL.
  - An unknown id, a missing param, or a missing `from` throws. A build must fail on a bad
    link; it must never render `undefined` into an `href`.
- `home(siteKey, { from })`: the same, for a site's home.
- `siteOf(url)`: which site a URL belongs to, for the checks in 3.6.

Each app states which site it is exactly once (an `ASOC_SITE` constant in its config, imported
by its layouts) and passes it as `from`. Flipping a site from `folded` to `split` is then a
one-word change that rewrites every link to it, on every site, at the next build.

House pages that are not moving (`/about/`, `/privacy/`, `/contact/`, product pages) also get
route ids, because the other three sites link to them. From the house they resolve to a path;
from anywhere else, to an absolute URL.

### 3.2 What must go through the registry

Replace every one of these. They were found by grep on 2026-12-08; grep again, the list will
have grown.

- `packages/roster/sections.js`: the `href` of each section.
- `apps/asoc-com/src/scripts/crumbs.js`: the section map and the architecture-tools special case.
- `apps/asoc-com/src/components/HomeCarousel.astro` and `HouseFooter.astro`.
- `apps/asoc-com/src/pages/tools.astro`, `about.astro`, `privacy.astro`, and every page under
  `architecture/`, `prints/`, `alloy/` and `cabinet/` that links to another section.
- `apps/asoc-com/src/layouts/ProductLayout.astro`.
- `packages/roster/roster.public.json`: any `web` or `hubUrl` value that points at a route in
  section 2. Store the route id, or keep the URL and make `packages/roster/validate.mjs` fail
  when a house URL in the roster does not match the registry.
- `packages/kit/src/components/SiteHeader.astro`, `SiteFooter.astro`, `Seo.astro`.
- Anything in `api/` that builds a link into a moved section (mail bodies, ntfy messages).
- `robots.txt`, sitemap config, JSON-LD, Open Graph `og:url`.

Links inside markdown content cannot call a function. Write them as `route:tools.sun` and
resolve them with a small remark plugin shared by all apps, so content does not hardcode an
address either.

### 3.3 The shared bar

One component in `packages/kit`, rendered by every page of the house, tools and work sites.

- Three items, in this order: **Apps** (house home), **Work** (work home), **Tools** (tools
  home). Addresses come from `home()`.
- The current site's item is marked with `aria-current="true"` and carried by weight and an
  underline, not by colour alone (the rule already stated in `sections.js`).
- The wordmark always goes to the house home, from every site.
- The bar is plain links. It works with JavaScript off. No dropdowns.
- Prints is not in the bar. The prints site renders the bar with no item current, and shows
  its own name beside it.
- `SiteHeader.astro` today carries four in-page anchors (`/#daily-cells` and so on) that only
  mean something on the house home. Keep them on the house as a second row or drop them from
  the header; do not ship them to the other sites.
- On a phone the three items stay visible. Do not collapse three links into a menu.

### 3.4 The shared footer

Move `HouseFooter.astro` into `packages/kit` and render the same footer on all four sites.

- About, FAQ, Fonts, Extensions, Privacy, Terms, Contact resolve to the house.
- Add one quiet line of sibling links: Apps, Work, Tools, Alloy Prints, The Cabinet.
- Privacy and Terms are one document each, on the house. Do not copy them per site. Where a
  site collects something (the commission form, a print order), the form links to the house
  privacy page.

### 3.5 Contextual links

The bar gets someone between sites. These get them between related things. Add each pair in
both directions:

| From | To |
|---|---|
| Every tool page | The house, as a "made by A System of Cells" line in the footer area |
| A tool that belongs to an app (Typewright; the cells and texture generators) | That app's product page on the house |
| A product page whose app has a web tool | The tool |
| The four architecture calculators | `work.home` and `work.commission` |
| `work.home` and each project page | `tools.architects` |
| `tools.alloy` and the Alloy tool pages | `prints.home` ("have it printed") |
| `prints.home` and `prints.slicer` | `tools.alloy` |
| House home: the section tiles | Each site's home |

Write the pairs as data in `packages/sites` (`related.js`) so a test can assert that each pair
exists in both directions in the built pages.

### 3.6 Link behaviour

- Links between the four sites are ordinary same-tab links. No `target="_blank"`, no
  `rel="nofollow"`: they are one house, and these links are how ranking flows between domains.
- Breadcrumbs never cross a site. Each site's trail starts at that site's home. The bar does
  the cross-site work.
- Every page's canonical tag names its own origin. Never point a canonical at another site.
- Each site has its own `robots.txt` and its own sitemap listing only its own pages.
- JSON-LD: one `Organization` with `@id` `https://www.asystemofcells.com/#org`. Each site emits
  a `WebSite` node for its own origin whose `publisher` is that `@id`.
- Fonts, the favicon and Open Graph images are served by each site from its own `public/`.
  Do not load a font from another origin. See how `apps/asoc-dev` gets its fonts and follow it.
- `og:image` for a page is on that page's own origin.

### 3.7 Checks that keep it true

Add all four to the build and to `.github/workflows/site-build.yml`.

1. **No hardcoded cross-site link.** `scripts/check-links-source.mjs` fails when a source file
   outside `packages/sites` contains the origin of any site as a literal, or an `href`, `to`,
   `url` or `destination` beginning with a `legacy` prefix of a route owned by another site.
   Allow-list only `astro.config.*` `site:` lines if they cannot import the registry.
2. **No dead link, on any site.** `scripts/check-links-built.mjs` builds nothing itself; it
   takes the four `dist` folders, maps each origin to its folder, and for every `<a href>` in
   every built page asserts the target file exists in the right folder, anchors included. No
   network.
3. **Every moved page redirects.** For each route whose site is `split`, the generated redirect
   table has its `legacy` path, the target file exists in the target `dist`, and no redirect
   target is itself a redirect source.
4. **Every contextual pair exists both ways**, from `related.js`.

## 4. Redirects

Generate them from the registry; never hand-write one for a moved page.

- `scripts/build-redirects.mjs` emits, for each route whose site is `split`, a permanent
  redirect from the house `legacy` path to the absolute new address, with and without the
  trailing slash, matching the style already in `vercel.json`.
- Write the output in the format of whichever host serves the house when you run. Check, do not
  assume: a migration from Vercel to Cloudflare is planned. If `vercel.json` is still the live
  config, merge the generated entries into its `redirects` under a marked block. If the house
  is on Cloudflare, emit the `_redirects` file into `apps/asoc-com/public/`.
- Note for the Vercel case: the root `vercel.json` is read by every Vercel project whose Root
  Directory is `/`, so a new project for a new app would inherit the house's redirects, crons
  and functions. Give each new app its own project config that overrides them, and say in the
  PR how you verified it. This is one reason to do S4 to S6 after the hosting move if the owner
  agrees.
- A `folded` site emits no redirects. That property is what makes S1 to S3 safe.

## 5. Things that depend on the origin

- **The Counter API** (`api/counter`, on the house). `_handler.js` is same-origin today.
  Change it to an explicit allow-list built from the registry: answer `OPTIONS` preflights, and
  set `Access-Control-Allow-Origin` to the request's origin only when it is one of the four.
  Never `*`. On the client, `apps/asoc-com/src/scripts/counter-api.js` builds a relative
  `/api/counter/?__p=` address; make it prefix the house origin when `from` is not the house.
  Add tests for an allowed origin, a refused origin and a preflight. (This replaces the proxy
  suggested in the plan: an allow-list does not depend on the host.)
- **Uploads.** The slicer uploads to R2 with a presigned `PUT`. The bucket's CORS lists the
  house only. That is an owner step in the S6 runbook; the code cannot fix it.
- **`SITE_URL`** stays the house. Order-status links keep working because `/orders` did not move.
- **Saved state.** `localStorage` and IndexedDB are per origin. The generators, the viewer and
  the slicer lose anything saved on the house when they move. List what each tool stores in the
  PR description. Do not build a migration; the site is pre-launch.
- **Shared code.** `counter-api.js`, `daytheme`, `crumbs.js`, the layouts and anything else two
  apps need go into a package (`packages/kit` or a new `packages/shell`). Do not copy a file
  between apps. Update the paths in the root `test` script as files move, and keep every
  existing test passing.
- **The e2e scripts** (`scripts/e2e-prints.mjs`, `e2e-practice.mjs`, `e2e-home.mjs`) assume
  everything is in one `dist`. Point each at the `dist` that now holds its pages.
- **`scripts/fetch-forge.mjs`** and the Forge `noindex` header move with `/alloy/` to the tools
  app's build.

## 6. Analytics boundary

The rule in the README is unchanged and applies per page on every site.

- `apps/asoc-tools`: import no analytics module at all, the way `apps/fonebrew-app` does. Every
  page there is one where someone makes or runs something, or sits one click from it.
- `apps/alloy-prints`: the same. It is a slicer and an order flow.
- `apps/asoc-works`: pages that describe the practice may opt in; `commission` never does.
- Shared layouts in `packages/kit` must not import `@vercel/analytics` (README: Astro collects
  scripts from the module graph, so a shared import ships the script everywhere). Each app's own
  thin `BaseLayout` decides.
- Extend `docs/handoff/tools/check-analytics-boundary.sh` to scan every app's `src/pages`, and
  the `public` check to every app's `public`.
- Do not add an analytics vendor. If the house's vendor has changed by the time you run, use
  what the house uses.

## 7. Phases

| Phase | What | Visible change | Who merges |
|---|---|---|---|
| S1 | `packages/sites`: registry, `link()`, redirect generator, checks 1 to 3. Replace every hardcoded link (3.2). All sites `folded`. | None. The built HTML should differ only where a link was already wrong. | You |
| S2 | Shared bar and shared footer in `packages/kit`, on the house. Contextual links (3.5) and check 4. | The bar and the sibling line appear. | You |
| S3 | Move shared layouts and scripts into packages (section 5). Counter allow-list and client change, with tests. Extend the boundary check. | None. | You |
| S4 | `apps/asoc-tools`: move the tools routes, set `tools` to `split`, generate redirects, add `dev:tools` and `build:tools`, add to CI. | Tools live on `asoc.tools`. | **Owner** |
| S5 | `apps/asoc-works`: the same for `work`. | Architecture lives on `asoc.works`. | **Owner** |
| S6 | `apps/alloy-prints`: the same for `prints`. | Prints live on `prints.asoc.works`. | **Owner** |

For S1, prove "no visible change": build the house before and after, diff the two `dist`
folders, and paste a summary of the diff into the PR.

### Cutover runbook (put this in the S4, S5 and S6 PR descriptions, filled in)

Until cutover, the short domain is a redirect rule on Cloudflare that sends visitors to the
house. If the house starts redirecting back before the short domain serves the real site, the
two bounce forever. So the new site goes live first, from the PR branch:

1. Create a hosting project for the new app on this repo. Build command, output directory and
   Root Directory as in the README's "Deploying the second and third sites".
2. Set that project's **production branch to this PR's branch**.
3. Open the project's own preview address and check the pages, the bar and one form.
4. Attach the domain to the project, then delete that hostname's redirect rule on Cloudflare
   and replace its placeholder DNS record with the record the host asks for. The short domain
   now serves the real site. The house still serves its own copy; both work.
5. Merge the PR. The house drops its copy and redirects to the short domain.
6. Set the new project's production branch back to `main`.
7. Check three old house addresses redirect in one hop, and one form submits.
8. S6 only: add `https://prints.asoc.works` to the R2 bucket's CORS.

List in each PR the exact old addresses to test at step 7.

## 8. Acceptance

- `pnpm build` and every `build:*` pass; `pnpm test` passes; all four checks in 3.7 pass.
- No source file outside `packages/sites` contains a site origin or a cross-site path.
- Every route in section 2 either serves a page on its site or redirects to one, never both and
  never neither.
- The bar and footer are byte-identical in markup across sites apart from the current item
  and the resolved addresses.
- With JavaScript off, every cross-site link still works.
- A form on a moved page reaches the Counter; a request from an origin outside the registry is
  refused.
- Each PR description lists: what moved, the owner steps, what each moved tool stored locally,
  and anything this document got wrong about the repo.

## 9. Sunsetting a site

Set its `mode` back to `'folded'`, move its pages back into `apps/asoc-com` under the `legacy`
paths, and rebuild. Every link on every site follows, and the generated redirects for it
disappear. Then point the short domain's redirect rule at the house again. Keep the domain
registered.
