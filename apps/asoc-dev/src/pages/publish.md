---
layout: ../layouts/DocLayout.astro
title: Publish
description: How to get a Clackpad extension listed in the store, what a reviewer looks for, and how to share everything else.
---

You can hand anyone a file and they can import it. To be listed in the [extension store](https://www.asystemofcells.com/extensions/), and inside Clackpad's own Browse screen, send a pull request.

## List a Clackpad extension

1. Fork [the site's repository](https://github.com/mbaliga/asystemofcells) and add a folder under `extensions/clackpad/` with your `extension.json`, a `README.md`, a `LICENSE`, a `CHANGELOG.md` and a PNG icon of at most 64 KB.
2. Add an entry for it in `extensions/clackpad/catalog.json`.

   ```json
   { "dir": "sign-off", "status": "community", "noncommercial": true, "category": "typing", "tags": ["text"], "screenshots": [] }
   ```

3. Build the store files and commit what it writes.

   ```sh
   node extensions/tools/build.mjs clackpad
   ```

4. Open the pull request, one extension each. The same command runs there with `--check` and has to pass.

The app checks the file's hash before it opens it, then checks that the id, version and permissions match the listing.

## What a reviewer checks

- Something visible uses every permission, and the description says so.
- Pages do what the description says. No remote scripts, no hidden or minified code without its source.
- The name and icon don't suggest a company made or endorses it.
- Everything inside is yours to share, and the licence text is in the folder.
- The version is new.

You get a yes, a list of changes, or a no with the reason. We mark an extension `community` after review, or `fan-made` when it pays tribute to someone else's product. Fan-made ones are free and say they are unofficial.

An extension comes off the list without notice if it is malicious, misleading, or uses work it had no right to. Copies people already have keep working.

## Themes

A Clackpad theme can go in the store inside an extension, up to four in one. [Here is how](/clackpad/themes/#put-it-in-the-store). Themes for the other apps have no store yet. Share the file.

## Alloy Forge packages

There is no Forge store yet. Put the `.alloyext` file at an `https` address, a GitHub release for example. People paste that address in Settings, Extensions. Your host has to allow requests from other sites, or the browser will block it; if it does, they can download the file and choose it instead.

The `integrity` value in the manifest shows the file was not edited after it was packed. It does not say who made it, so publish where people already know you.

## Before you send anything

- It installs on a clean copy of the app.
- Turning it off puts everything back.
- It works in light and dark, and with the text size turned up.
- The description fits in one sentence, and someone else understood it.
