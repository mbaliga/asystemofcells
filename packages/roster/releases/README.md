# Downloads, release history, roadmap and known issues

One file per app, named after its slug. `scripts/releases.mjs` writes the section into the app's page, between
`<!-- releases ... -->` and `<!-- /releases -->`. Don't edit that part of the page by hand.

    pnpm releases            write every page
    pnpm releases:preview    write the pages into .preview, with the lines still waiting for the owner
    node scripts/releases.mjs --check    runs in every build, and stops it if a page is out of date or a fact is wrong

This repository is public. Facts about an app whose code is private go in here only once the owner has said they are public.

## What goes in a file

- `repo`: owner/name, only if anyone can open it. It turns on "Find it on GitHub" and "Report another one".
- `platforms`: one for each device, in the order to list them. `state` is `released`, `testing`, `building` or `none`.
  Released and testing need a link that works for the visitor. Building and none must not have one.
- `links`: `store` is `play`, `fdroid`, `appstore`, `msstore`, `openstore`, `flathub`, `snap`, `github-file`, `web` or `beta`.
  A file is always a release file on GitHub. Build pages are refused, because their files expire.
- `releases`: newest first, each version once. One can be `current` and one can be `next`, which has no date.
- `roadmap`: `building` or `planned`. No dates.
- `issues`: `fixed` names the version that fixes it.
- `source`: where the fact comes from. Every entry needs one. It is never shown.
- `confirm`: a question for the owner. While it is there the entry stays off the public page. Take the key out to show it.

`_site.json` holds the beta page's address. "Join the beta" shows only for an app that `public/beta/apps.js`, the beta page's own list,
has as ready to join. Run `pnpm releases` after changing that list. The build stops if you forget.

The device is worked out in the visitor's browser by `kit/releases.js`. Nothing is stored or sent. Every other device
stays one press away, because the guess can be wrong: an iPad says it is a Mac.

## Where the facts come from

A public app keeps its own facts, in `CHANGELOG.md` and `release/app.json` in its own repository. See `release-kit/README.md`.
List it under `pull` in `_site.json`, as `"brwzr": "mbaliga/brwsr"`, and `scripts/releases-pull.mjs` brings its versions, files,
plans and known issues over once a day, as a draft pull request. A question under `confirm` survives a pull.

A private app is never pulled. Its file is written by hand.
