---
layout: ../layouts/DocLayout.astro
title: Colophon
description: How asystemofcells.dev is put together, where its facts come from and what it does not do.
---

This site is static files, built with Astro in the same repository as asystemofcells.com. Both read one list of apps and share one design kit. [The source is public](https://github.com/mbaliga/asystemofcells/tree/main/apps/asoc-dev).

## Where the facts come from

The guides are written from the apps' code, not from their descriptions. The Alloy Forge reference is generated from the table Forge itself checks calls against. The Clackpad schema is the one its tools use.

Every example is a real file. The page shows it, you download the same one, and a test runs on it before the site can change. The theme maker's output was run through the theme code of Clackpad, Liftoff, Fotoz, Fonebrew and Typewright, across more than two thousand random palettes.

Where something is on a branch or only planned, the page says so.

## What runs in your browser

The command line, the shortcuts, the copy buttons, the filter on the roster and the theme maker. This browser remembers light or dark, the theme you put on the site, the face you read in and your last palette in the maker. Nothing is sent anywhere.

There are no cookies, no page counts and no third-party scripts or fonts.

## Type

Everything is JetBrains Mono. If long guides are easier for you in a proportional face, type `font sans` and the running text turns to Hyle Grotesk, the house face. Both are served from here.

## Without a browser

Every guide is also plain markdown at the address its path shows. [llms.txt](/llms.txt) lists them.

```sh
curl https://asystemofcells.dev/clackpad/extensions.md
```

The shortcuts are single keys. If they get in the way of your own tools, `keys off` stops them.

## Mistakes

If an app does something these pages don't say, the app is right and the page is wrong. [Tell us](https://www.asystemofcells.com/contact/), or fix it and send a pull request.
