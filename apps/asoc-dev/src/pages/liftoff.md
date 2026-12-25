---
layout: ../layouts/DocLayout.astro
title: Liftoff
description: The home screen takes theme files. One file can set the mode, the accent, the wallpaper, icon shape, dock and font.
app: liftoff
---

```json file=liftoff/pond.liftofftheme
```

Everything in `settings` is optional. What you leave out stays as the person had it, but a theme has to change at least one thing.

## Settings

| Key | Values |
|---|---|
| `themeMode` | `dark` `amoled` `light` |
| `accent` | `#RRGGBB` |
| `wallpaper` | `{ "kind": "solid", "color": "#RRGGBB" }` or `{ "kind": "gradient", "from": "#RRGGBB", "to": "#RRGGBB", "angle": 90 }` |
| `iconShape` | `original` `rounded` `squircle` `circle` `square` |
| `iconTint` | `none` `accent` `mono` |
| `iconPlate` | `true` `false` |
| `dockStyle` | `standard` `transparent` `3d` |
| `uiFont` | `space_grotesk` `system` `inter` `manrope` `dm_sans` `jetbrains_mono` `atkinson` `lexend` |
| `calmStyle` | `none` `regular` `edgedots` `cornerbloom` `bottomglow` `beam` |

`angle` runs from 0 to 360. `name` is required. `author` and `version` are optional. Each is up to 80 characters, and the file is up to 64 KB. There is a [schema](/schemas/liftoff-theme.schema.json).

A theme can't carry a photo, a video or a live wallpaper.

## Import and export

**Ground Control, Look, Themes, Import theme.** The person sees what will change before it does, and can undo it.

**Export current look** in the same place writes a file from the phone as it is now. It is the quickest way to start one.

## Icon packs

Liftoff reads the icon packs already on Google Play for other launchers. If you make one, it should work with nothing extra to add.
