---
layout: ../layouts/DocLayout.astro
title: Fonebrew
description: The agentic IDE on your phone has a theme format and a format for loops. Both are written and neither is in a release yet.
app: fonebrew
---

Fonebrew has its own developer site, [fonebrew.dev](https://fonebrew.dev/), with the full format documents, a loop builder and a checker for runs. This page covers the parts it shares with the other apps.

## A theme

```json file=fonebrew/pond.theme.json
```

| Key | Rule |
|---|---|
| `id` | Like `org.example.sea`. Ids that start with `dev.fonebrew.` are ours |
| `kind`, `capabilities` | Always `theme` and `["appearance.write"]` |
| `license` | A short licence name, or `NOASSERTION` |
| `theme.mode` | `DARK`, `LIGHT` or `SYSTEM` |
| `theme.accent` | `#RRGGBB` |
| `theme.texture` | 0 to 1, how much grain |
| `theme.gradient` | Optional. The page fades from the accent to this, lightly |
| `theme.colors` | Optional, all seven or none. Needs `DARK` or `LIGHT` |

Add it in **Settings, Look**. The person sees it before anything changes.

## What it refuses

Fonebrew marks where a run happened and how it went with fixed colours, and each comes with a shape or a word. Your grounds have to carry them, so a mid-grey background is refused. Text needs 4.5 to 1 on all three grounds and the accent needs 3 to 1.

The [theme maker](/themes/maker/) moves a ground just far enough when it has to, and tells you.

## Loops and scripts

A loop is a `.floop.json` file: the steps of a piece of work, the limits on it and what counts as done. Its builder and reference are on [fonebrew.dev](https://fonebrew.dev/). Scripts are designed and not built, so there is nothing to write against yet.
