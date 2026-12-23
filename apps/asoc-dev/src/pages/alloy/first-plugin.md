---
layout: ../../layouts/DocLayout.astro
title: Your first Forge plugin
description: Build Spacer, a plugin that adds a tube to hold a board off a wall, and a check that says whether its wall will print.
---

You'll make **Spacer**: a new shape in the feature list with its own fields, and a row in the scorecard. Two files. You can [download the finished package](/examples/alloy/spacer.alloyext) and install it first.

## 1. The manifest

Make a folder called `spacer` with this in it.

```json file=alloy/spacer/alloy-extension.json
```

Forge reads `fields` before any of your code runs, so it can draw the form. `num` is a number or an expression using the design's parameters. The others are `vec3`, `enum` and `text`. The names `name`, `body`, `op`, `id`, `type`, `ext`, `suppressed`, `locked`, `frame`, `template` and `stylePack` are taken.

## 2. The code

```js file=alloy/spacer/main.js
```

`expand` gets each field as a number, with expressions worked out. It returns up to 64 built-in shapes. Each can set its own `op`: `add`, `cut`, `intersect` or `ref`. A cut applies to the whole body the spacer belongs to.

In the check, fields are still the text the person typed. If you support parameters there, look the name up in `project.params`.

`validity` says how far to trust the row. `estimate` counts towards the result. `experimental` is shown and never decides it.

## 3. Pack it

```sh
node tools/pack-ext.mjs ../../spacer ../../spacer.alloyext
```

Run it again after every change. Forge refuses a package whose files don't match its `integrity` value.

## 4. Try it

1. Open [Forge](https://forge.asystemofcells.com), then **Settings**, then **Extensions**, and choose the file.
2. Read the prompt. It says **Plugin**, because nothing in the manifest needs more.
3. Add a feature and pick **Spacer**. Change the wall to `0.8` and look at the scorecard.

`console.log` from your code shows on the package's row in the same screen.

## Shapes you can return

| Type | Main fields |
|---|---|
| `box` | `size: [x, y, z]`, `radius`, `edges`, `anchor`: `center`, `bottom` or `min` |
| `cylinder` | `d`, `d2` for a cone, `h`, `anchor`: `bottom` or `center` |
| `sphere` | `d` |
| `slot` | `length`, `width`, `h`, `anchor` |
| `hole` | `d`, `depth` with `0` for right through, `dir`, `cboreD`, `cboreDepth`, `cskD` |
| `standoff` | `d`, `h`, `holeD`, `holeDepth`, `dir` |
| `shell_box` | `size`, `wall`, `floor`, `radius`, `top`: `open` or `closed` |

All take `pos`. Solids also take `rot`. `dir` is one of `+x` `-x` `+y` `-y` `+z` `-z`. Lengths are millimetres. `import` and `split` can't be returned.

## Next

- [Every call and permission](/alloy/reference/)
- [Make a look instead](/alloy/style-packs/)
