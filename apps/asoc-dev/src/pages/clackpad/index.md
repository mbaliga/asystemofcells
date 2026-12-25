---
layout: ../../layouts/DocLayout.astro
title: Clackpad
description: The keyboard takes extensions, themes and whole layouts. All three are plain JSON, and none of them runs code in the keyboard.
app: clackpad
---

## Pick one

| You want to | Make a | Start with |
|---|---|---|
| Add buttons that type, save, share or open something | Extension | [First extension](/clackpad/extensions/) |
| Change colours, key shape and light | Theme | [Themes](/clackpad/themes/) |
| Move keys, or add layers | Layout | [Layouts](/clackpad/layout-designer/) |
| Feel your own effect under the keys | Haptic waveform | [HAfx Studio](/hafx/#under-clackpads-keys) |

## In the browser

Nothing to install, and nothing is uploaded.

- [Extension Studio](https://www.asystemofcells.com/clackpad/extension-studio/) builds, checks and packs an extension.
- [Layout designer](https://www.asystemofcells.com/clackpad/layout-designer/) edits keys and layers.
- [Theme maker](/themes/maker/) writes a theme from eight colours.

## On the command line

The tools are three small Node scripts in [the site's repository](https://github.com/mbaliga/asystemofcells/tree/main/extensions/sdk). They use the same rules as the app.

```sh
git clone https://github.com/mbaliga/asystemofcells
cd asystemofcells
node extensions/sdk/create.mjs hello my-ext --id com.example.hello --author "Your Name"
node extensions/sdk/validate.mjs my-ext
node extensions/sdk/pack.mjs my-ext hello.cpx
```
