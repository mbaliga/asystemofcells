---
layout: ../../layouts/DocLayout.astro
title: Themes
description: One set of colours, and the file each app needs. The shared colour file, the rules that keep a theme readable, and where to import it.
---

Eight colours for light and eight for dark describe a theme for every app. Fotoz and Runout read that file as it is, and Fylz, Brwzr and You've got Mail will from their next releases. The others have richer formats, and the [theme maker](/themes/maker/) writes those from the same colours.

## The shared colour file

```json file=shared/pond.json
```

| Key | Used for |
|---|---|
| `primary` | The accent: the main button, the selected thing |
| `secondary`, `tertiary` | Supporting colours, used less |
| `background` | Behind everything |
| `surface` | Bars and sheets |
| `surfaceVariant` | Raised or set-in areas |
| `onBackground`, `onSurface` | Text and icons on those grounds |

All sixteen are required. Write colours as `#RRGGBB`. `version` is `1`, and `name` is what people see in the picker. The [JSON Schema](/schemas/colours.schema.json) will complete the keys in your editor.

## Which app reads what

| App | File | More than colour |
|---|---|---|
| [Fotoz](/fotoz/) | The shared file | |
| [Runout](/runout/) | The shared file | |
| [Fylz](/fylz/#themes) | The shared file | Written, not released |
| [Brwzr](/brwzr/) | The shared file | Dark half only. Written, not released |
| [You've got Mail](/mail/) | The shared file | Both halves at once. Written, not released |
| [Clackpad](/clackpad/themes/) | `clackpad-theme/1` | Key shape, frets, board texture, light effects |
| [Liftoff](/liftoff/) | `liftoff-theme` | Wallpaper, icon shape, dock, font |
| [Fonebrew](/fonebrew/) | `fonebrew-extension` | Grain. Written, not released |
| [Typewright](/typewright/) | `typewright-theme` | Every line and node on the canvas. Written, not released |

## Readable in every app

Text needs a contrast of at least 4.5 to 1 against what it sits on. Lines, icons and accents need 3 to 1. The apps handle a miss differently.

- **Clackpad** corrects the colour and tells the person.
- **Fonebrew** and **Typewright** refuse the theme and say which colour is at fault.
- **Fylz**, **Brwzr** and **You've got Mail** say that text may be hard to read, and let the person decide.
- **Fotoz**, **Runout** and **Liftoff** take it as it is, so checking is on you.

The theme maker checks all of this as you go. If a colour has to move for one app, it moves in that app's file only, and it says so.

## Things a theme can't change

Some colours carry a message, so they stay fixed. In Fonebrew, the marks that say where a run happened keep their own colours. In Typewright, only the close button may be red. Clackpad keeps its key faces to its own styles.
