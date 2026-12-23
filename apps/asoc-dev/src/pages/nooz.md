---
layout: ../layouts/DocLayout.astro
title: Nooz
description: The news reader takes any list of feeds as OPML, and gives you yours back the same way.
app: nooz
---

```xml file=nooz/feeds.opml
```

Import and export are on the sources screen. Nooz reads every `outline` that has an `xmlUrl`. Folders are flattened, so the feeds arrive and the folder names don't.

## If you publish a feed

There is nothing to register. An RSS or Atom address is enough. Give each item a stable id, a date and a link, and put the full text in the feed if you want people to read it offline.

## Themes

Nooz takes no theme files yet.
