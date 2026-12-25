---
layout: ../layouts/DocLayout.astro
title: Formats
description: Every file format in one place, with a sample to download and a schema where there is one.
---

If you are writing a tool that makes files for the apps, start here.

## Files

| Format | File | Sample | Schema | Reference |
|---|---|---|---|---|
| Shared colours | `.json` | [pond.json](/examples/shared/pond.json) | [schema](/schemas/colours.schema.json) | [Themes](/themes/) |
| Clackpad extension | `.cpx` | [signoff.cpx](/examples/clackpad/signoff.cpx) | [schema](/clackpad/schemas/extension.schema.json) | [Reference](/clackpad/reference/) |
| Clackpad theme | `.json`, `.cptheme` | [pond.json](/examples/clackpad/pond.json) | [schema](/schemas/clackpad-theme.schema.json) | [Themes](/clackpad/themes/) |
| Clackpad layout | `.cpkeymap.json` | [numbers.cpkeymap.json](/examples/clackpad/numbers.cpkeymap.json) | | [The keymap file](/clackpad/layout-designer/file-format/) |
| Alloy Forge package | `.alloyext` | [spacer.alloyext](/examples/alloy/spacer.alloyext) | | [Reference](/alloy/reference/) |
| Liftoff theme | `.liftofftheme` | [pond.liftofftheme](/examples/liftoff/pond.liftofftheme) | [schema](/schemas/liftoff-theme.schema.json) | [Liftoff](/liftoff/) |
| Fonebrew theme | `.theme.json` | [pond.theme.json](/examples/fonebrew/pond.theme.json) | | [Fonebrew](/fonebrew/) |
| Typewright theme | `.json` | [pond.typewright.json](/examples/typewright/pond.typewright.json) | [schema](/schemas/typewright-theme.schema.json) | [Typewright](/typewright/) |
| Haptic effect | `.ahap` | [knock.ahap](/examples/hafx/knock.ahap) | | [HAfx Studio](/hafx/) |
| Feed list | `.opml` | [feeds.opml](/examples/nooz/feeds.opml) | | [Nooz](/nooz/) |

## Using a schema

Add a `$schema` line while you write and your editor will complete keys and flag mistakes. Take it out of a Clackpad extension before you pack it: that format refuses keys it doesn't know.

```json
{ "$schema": "https://asystemofcells.dev/schemas/liftoff-theme.schema.json" }
```

In VS Code you can leave the file alone and map it in settings.

```json
"json.schemas": [
  { "fileMatch": ["*.liftofftheme"], "url": "https://asystemofcells.dev/schemas/liftoff-theme.schema.json" }
]
```

A schema can check shape. It can't check contrast, or that a permission matches what you use. The app has the last word.

## Colours

Every theme takes `#RRGGBB`. The shared file and Clackpad also take transparency, in different orders: `#AARRGGBB` in the shared file, `#RRGGBBAA` in Clackpad. Use plain `#RRGGBB` and it is the same everywhere.
