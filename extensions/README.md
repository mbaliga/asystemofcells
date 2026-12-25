# Extensions

One folder per app: `extensions/<app>/`. Themes are in [`themes/`](../themes/README.md), one folder per theme.

```
extensions/<app>/
  catalog.json          the list: category, status, tags, and what a visitor needs to know about the app
  <name>/               the package itself. Everything in here ships to people
  listing/<name>/       its page on the site: words, logo, screenshots, demonstration, review. Never packed
  dist/                 built packages (generated, committed)
  store.json            what the site shows (generated)
  index.json            what the app's own Browse screen reads (generated, only for apps that have one)
```

- Store: `/extensions/`. A page each: `/extensions/<app>/<name>/`.
- Clackpad's in-app Browse reads `extensions/clackpad/index.json` from `main`. Its shape belongs to the app.
- After any change: `pnpm store:build`. CI runs the same tools with `--check`.
- A published version never changes its contents. Change anything inside `<name>/` and it needs a new version number.

## Add an extension

1. Put the package in `extensions/<app>/<name>/`, and a line in `catalog.json`.
2. `node extensions/tools/build.mjs <app>`
3. Make its logo: [LOGOS.md](LOGOS.md).
4. Make its page: [PAGES.md](PAGES.md).
5. Work through [MARKETING.md](MARKETING.md) until `node extensions/tools/ready.mjs <app>/<name>` has nothing open.

## Add an app

Write `extensions/<app>/catalog.json` and `tools/formats/<app>.mjs`, which says how that app's packages are checked and packed. Clackpad and Alloy Forge have one. A permission needs its plain words in `tools/permissions*.json` before anything that asks for it can be listed.

An Alloy Forge `catalog.json` starts like this:

```json
{
  "name": "Alloy Forge extensions",
  "updated": "2026-12-25",
  "base": "https://raw.githubusercontent.com/mbaliga/asystemofcells/main/extensions/alloy-forge",
  "source": "https://github.com/mbaliga/asystemofcells/tree/main/extensions/alloy-forge",
  "app": {
    "slug": "alloy-forge", "name": "Alloy Forge", "page": "/alloy/", "logo": "alloy",
    "line": "Design an enclosure in the browser", "file": ".alloyext",
    "install": ["Download the file.", "In Forge, open Settings, then Extensions, and choose it.", "Read what {name} is allowed to do, then install it."]
  },
  "extensions": [{ "dir": "desk-stand", "category": "mounts", "status": "house", "tags": [] }]
}
```

Pages say an extension is free. If its license asks for payment, put `"free": false` on its line in `catalog.json`.

Forge's manifest rules are stricter than the ones here. Run `ALLOY_REPO=/path/to/Alloy node extensions/tools/build.mjs alloy-forge` to open every package with Forge's own loader too. The package ships everything in its folder, so keep its `CHANGELOG.md` in `listing/<name>/`.

`tools/` is shared by every app. `sdk/` is copied from the Clackpad repository (`clackpad/extensions-sdk`). Reviewers of a Clackpad package also use `docs/EXTENSIONS_REVIEW.md` there.
