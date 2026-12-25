---
layout: ../../layouts/DocLayout.astro
title: Style packs
description: A look for an Alloy Forge enclosure, written as data. Texture, corners, colour and a line telling the AI what good looks like.
---

A style pack changes how an enclosure looks. It is the closest thing Forge has to a theme, and it needs no code and no permission.

```json file=alloy/pond-style/alloy-extension.json
```

The package still needs a `main.js`. One comment is enough. [Download this one packed](/examples/alloy/pond-style.alloyext).

## Fields

| Field | What it does | Range |
|---|---|---|
| `set.style` | The surface | `monolith`, `bullet`, `cell` |
| `set.textureDensity` | How fine | 0.3 to 3 |
| `set.textureDepth` | How deep, in mm | 0.2 to 1.2 |
| `set.textureGap` | Flat space between cells, in mm | 0.6 to 3 |
| `set.textureSeed` | Which arrangement | a whole number |
| `radiusScale` | Rounder or tighter corners | 0.3 to 2 |
| `color` | The body's colour | `#rrggbb` |
| `words` | What people can say to ask for it | lower case |
| `ai` | One line for the assistant | |
| `rubric` | What a good result looks like, for the assistant and the critic | |

On a compact case the depth is held back so 0.6 mm of wall is left.

Applying a pack writes its values into the design. If the pack is removed later, the design keeps its look.
