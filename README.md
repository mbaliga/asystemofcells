# asystemofcells

Monorepo for `asystemofcells.com` (the product house), `asystemofcells.dev`
(the developer surface) and `fonebrew.app` (one cell with its own site), plus
the shared packages they consume.

```
apps/asoc-com       asystemofcells.com - the product house / marketing surface
apps/asoc-dev       asystemofcells.dev - the builder/engineering surface
apps/fonebrew-app   fonebrew.app       - Fonebrew's main site, with its privacy and terms pages
apps/fonebrew-dev   fonebrew.dev       - help for building with Fonebrew: formats, tools, loops
packages/dev-shell  the terminal-style frame the .dev sites share
packages/kit        shared Astro components, layout, SEO, design tokens (from Hyle)
packages/roster     the single roster.public.json + a typed loader
```

Fonebrew has two sites of its own. `fonebrew.app` is its main site and
`fonebrew.dev` is developer support for it. `packages/roster`'s `hubUrl` for the
`fonebrew` entry points at `fonebrew.app`.

## The analytics boundary

One rule, and it is enforced by structure rather than by configuration:
**pages that describe the house are counted, pages where someone makes, reads,
or runs something are not.**

Cookieless Vercel Web Analytics runs on the Astro-rendered pages of `.com` and
on all of `.dev`. It never runs in the Nooz reader or the generators, because
those are static files under `apps/asoc-com/public/`, which Astro copies
verbatim and never injects into. No layout change can reach them.
**`fonebrew.app` runs none at all**, on any page — see below.

That distinction is load-bearing. Vercel's `beforeSend` hook is a
send-suppressor, not a load-suppressor: it still ships and runs the script and
merely skips the outbound request, and Vercel documents no way to keep the
script from loading on a route. So the only real mechanism is structural, and
`BaseLayout.astro` therefore defaults `analytics` to **false** and makes pages
opt in. A marketing page that forgets loses one datapoint; a tool page that
forgets would break a printed promise.

### The `analytics={false}` prop is not on its own a mechanism

Worth knowing before writing a page that opts out, because it is not obvious and
it was found by checking a build rather than by reading the code:

**Astro collects a page's `<script>`s from the static module graph, not from
what actually renders.** `@vercel/analytics/astro` does its work from a bundled
`<script>`, so a plain top-level `import Analytics from '@vercel/analytics/astro'`
in a layout puts the analytics chunk on **every page that layout renders**, even
where `{analytics && <Analytics />}` is false. Moving it behind a dynamic
`await import(...)` does not help either — Astro walks those too.

This is not currently a live leak: every Astro page in `.com` and `.dev` opts
in, so neither has an opted-out page shipping the script. It becomes one the
day either grows a page that opts out. `fonebrew.app` and `fonebrew.dev` are
plain files with no analytics in them, and their `_headers` tell the browser to
refuse a script from anywhere else.

`mdhv.xyz` is a separate repo entirely.

## Develop

```
pnpm install
pnpm dev            # asoc-com      -> asystemofcells.com
pnpm dev:dev        # asoc-dev      -> asystemofcells.dev
pnpm build          # asoc-com      -> apps/asoc-com/dist
pnpm build:dev      # asoc-dev      -> apps/asoc-dev/dist
pnpm build:fonebrew # both Fonebrew sites -> apps/fonebrew-app/dist, apps/fonebrew-dev/dist
```

`pnpm-workspace.yaml` already globs `apps/*` and `packages/*`, so a new app or
package needs no registration there — only its own `package.json` and, by
convention, a pair of root scripts like the ones above.

### Deploying the other sites

**Cloudflare.** The `.com` site deploys to Cloudflare Workers on each push to
`main` (`wrangler.jsonc`, `workers/asoc/`, `apps/asoc-com/public/_redirects` and
`_headers`); see `docs/CLOUDFLARE.md`. `vercel.json` at the repo root configures
the older `.com` project on Vercel only.

The two Fonebrew sites are static files on Cloudflare Workers too. Each has a
`wrangler.jsonc` in its own folder whose first lines give its build and deploy
commands, and neither needs anything installed to build.

See `packages/roster/README.md` for what's confirmed vs. still needs an owner
confirm in the product roster.

Multi-platform porting plan (a plan only, nothing in it is built): `docs/PORTING_PLAN.md`.

## Licence

Source-available and free for noncommercial use under the [PolyForm Noncommercial License 1.0.0](LICENSE). Commercial use needs a licence: see [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md). The fonts in this repository are not covered by that licence and keep the SIL Open Font License: see [NOTICE.md](NOTICE.md).

### Clackpad web tools

`apps/asoc-com/public/clackpad/` holds static copies of Clackpad's Studio (`/clackpad/layout-designer/`) and Extension Studio (`/clackpad/extension-studio/`). They are static files, so the analytics boundary applies: nothing is injected and nothing is counted. Refresh them from a Clackpad checkout with `node scripts/sync-clackpad-studio.mjs /path/to/Clackpad` and commit the result.
