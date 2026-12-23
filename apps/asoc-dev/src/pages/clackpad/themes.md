---
layout: ../../layouts/DocLayout.astro
title: Clackpad themes
description: "The clackpad-theme/1 pack: what each token changes, how contrast is checked, and how to share one or put it in the store."
---

A theme is one JSON file. It sits on top of the person's own settings, so anything you leave out stays as they had it, and choosing Default brings everything back.

```json file=clackpad/pond.json
```

The [theme maker](/themes/maker/) wrote this one. Import it in **Settings, Appearance, Theme, Import theme**.

## Colours

| Token | Changes |
|---|---|
| `palette.surface` | The board and the strip under the keys |
| `palette.ink` | The letters on the keys |
| `palette.accent` | Glow and the glide trail |
| `palette.accent-ink` | Letters on the accent |
| `palette.background` | What see-through colours are mixed over |
| `palette.danger`, `.warning`, `.success` | The battery bar |
| `keys.roles.letters`, `.alt`, `.modifiers`, `.cursor` | Letters, corner symbols, the shift light, the trackpad cursor |
| `glow.accent`, `.glide`, `.caps` | Each light on its own |

Colours are `#rgb`, `#rrggbb`, either with alpha at the end, or `rgb()` and `rgba()`.

## Shape and light

| Token | Values |
|---|---|
| `keys.style` | `soft` `sharp` `angled` `candy` `jelly` `holo` `stone` `chalk` `slate` `katli` |
| `keys.colorway` | `silver` `black` `violet` `forest` `red` `grey` |
| `keys.fret` | `silver` `black` `violet` `forest` `gold` |
| `keys.legend` | `printed` `blank` `braille` `stealth` |
| `board.texture` | `leather` `carbon` `marble` `wood` `metal` `glass` `fret` |
| `board.color`, `board.image` | A flat colour, or `images/name.png` in a `.cptheme` |
| `motion.finish` | `reflective` is still until touched. `radiant` breathes |
| `motion.reduce` | `true` turns motion down. A theme can't turn it up |

`chalk` and `katli` are pale boards, so give them dark letters. A theme can't recolour the key faces: they come from the style and the colourway.

In place of a style name you can describe a key.

```json
"style": { "type": "parametric", "form": "raised", "radius": 8, "depth": 0.4, "bevel": 0 }
```

The keyboard draws the closest style it has.

## Contrast

| Pair | At least |
|---|---|
| Letters on the surface | 4.5 to 1 |
| Letters on the key face | 3 to 1 |
| Accent letters on the accent | 3 to 1 |

A miss is corrected and the person is told. A wrong value, such as a style that doesn't exist, refuses the file and names the token.

## Pictures

Zip `theme.json` with an `images` folder and call it `something.cptheme`. At most two images, PNG, JPEG or WebP, 200 KB each, and 512 KB in all.

## Put it in the store

Wrap it in an extension. One can hold four themes.

```sh
node extensions/sdk/create.mjs theme pond-theme --id com.example.pond --author "Your Name"
```

Replace the file in `themes/`, change the name in `extension.json` to match, then [publish it](/publish/).

## Not yet

`type.family`, `palette.hairline`, `keys.roles.function` and `keys.roles.space` are read and checked, and nothing draws them yet. The number pad keeps its own colours.
