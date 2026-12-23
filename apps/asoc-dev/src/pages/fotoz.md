---
layout: ../layouts/DocLayout.astro
title: Fotoz
description: The gallery reads the shared colour file, for its own light and dark looks.
app: fotoz
---

```json file=shared/pond.json
```

[What each key colours](/themes/#the-shared-colour-file).

## Import

1. Open **Settings** and find the row of theme colours.
2. Tap **Custom…**.
3. Paste the JSON or pick the file. Fotoz shows it as plain text first, then applies it.

All eight keys are needed for both light and dark. If one is missing or isn't a colour, Fotoz names it, for example `Missing required field: colors.dark.primary`, and changes nothing.

Fotoz doesn't check contrast. The [theme maker](/themes/maker/) does.

## Editor looks

You can save a look in the editor, and it stays on that phone. Import and export for looks is planned.
