---
layout: ../layouts/DocLayout.astro
title: Brwzr
description: The browser's own interface will wear the shared colour file. It is written and not in a release yet.
app: brwzr
---

```json file=shared/pond.json
```

[What each key colours](/themes/#the-shared-colour-file).

Reading this file is [written](https://github.com/mbaliga/brwsr/pull/7) and not in a release yet.

## Import

1. Open **Settings** and find **Theme file**. Pick the file.
2. Brwzr shows its colours and the whole text. Tap **Use** and the theme's name.

If a key is missing or isn't a colour, Brwzr names it and changes nothing. **Back to brwsr's own colours** takes the theme off.

## What it colours

Brwzr is always dark, so it uses the dark half of your file. The light half still has to be there.

| Key | Where |
|---|---|
| `background` | Behind the wall of pages and the clock |
| `surface`, `surfaceVariant` | The orb's rim, menus, sheets and buttons |
| `onSurface` | Text and icons |
| `primary` | The accent: loading, a live pull, switches |

`secondary`, `tertiary` and `onBackground` aren't used. Web pages keep their own colours.

## Site styles

You can already change one site's colours, font and CSS from its menu. Sharing those as a file is planned.
