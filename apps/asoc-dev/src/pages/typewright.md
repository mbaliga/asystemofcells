---
layout: ../layouts/DocLayout.astro
title: Typewright
description: The type design app has themes for its drawing canvas, where every line and node has a job. Written, and not in a release yet.
app: typewright
---

```json file=typewright/pond.typewright.json
```

Only `canvas`, `ink` and `muted` are required. Any other role you leave out takes Typewright's own colour for a light or dark ground. There is a [schema](/schemas/typewright-theme.schema.json).

## Roles

| Role | Draws |
|---|---|
| `canvas`, `ink`, `muted` | The ground, the letter, quiet text |
| `accent`, `selectedNode` | What is active |
| `snapTarget` | Where a point will land |
| `cornerNode`, `smoothNode`, `offCurve`, `handleLine` | Points and handles |
| `metricLines`, `guides`, `constructionLines`, `gridLines` | The lines behind the letter |
| `comparison1` to `comparison4` | Other weights or fonts laid over it |

`grain` goes from 0 to 0.4 and `gridOpacity` from 0 to 0.3.

## The rules it checks

A theme can open with these broken, but it can't be saved until they hold.

- `ink` and `muted` need 4.5 to 1 on the canvas. Every line and node needs 3 to 1.
- `accent` and `snapTarget` have to look different from each other and from every kind of node. A change of lightness counts, so they still differ for someone who can't tell the hues apart.
- Nothing may be close to red. Only the close button is red.

These are hard to meet by eye. The [theme maker](/themes/maker/) looks for the nearest colours that pass.
