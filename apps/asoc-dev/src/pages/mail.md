---
layout: ../layouts/DocLayout.astro
title: You've got Mail
description: The mail app will wear the shared colour file, its dark and light halves at once. It is written and not in a release yet.
app: youve-got-mail
---

```json file=shared/pond.json
```

[What each key colours](/themes/#the-shared-colour-file).

Reading this file is [written](https://github.com/mbaliga/mail/pull/11) and not in a release yet.

## Import

1. Open **Settings**, then **Look**, then **Choose a theme file**.
2. The app shows both halves and the whole text. Tap **Use it**.

If a key is missing or isn't a colour, the app names it and changes nothing. **Use the app's own** takes the theme off.

## Both halves at once

Mail sits on a light sheet over a dark field, so one theme shows both of its halves on the same screen.

| Half | Where |
|---|---|
| `dark` | The bar at the top, and the rooms for finding, writing and rules |
| `light` | The open tab and the sheet: the headline, the list, an open conversation, settings |

Pick two halves that look right side by side.

The mail itself, the splash and the big Places wheel keep their own colours.

## Rules

The app writes its rules out as Sieve, the standard for mail servers. Reading rules from a file is planned.
