---
layout: ../../layouts/DocLayout.astro
title: Alloy Forge
description: A 3D design tool that runs in the browser. Packages can add shapes, checks, analyses, importers, exporters, looks and tools for its AI.
app: alloy-forge
---

Open it at [forge.asystemofcells.com](https://forge.asystemofcells.com). A package is a zip called `.alloyext` with `alloy-extension.json` and one `main.js`.

## What a package can add

| Kind | For example | Permission |
|---|---|---|
| `featureTypes` | A spacer, a cable clip | none |
| `stylePacks` | A look for an enclosure. [Data only](/alloy/style-packs/) | none |
| `checks` | "Walls are thick enough to print" | `checks` |
| `libraries` | Connectors and switches a part can be tagged as | `doc.ops` |
| `templates` | A DIN rail mount, wall ears | `doc.ops` |
| `importers` | Read a file into the design | `doc.ops` |
| `exporters` | Write the design out | `geometry.read` |
| `analyses` | Estimate heat or stress and colour the model | `doc.read` |
| `agentTools` | A tool the AI assistant can call | `agent.tools` |
| `loopSteps` | A step in the design loop | `loop` |
| `panes` | Your own panel | `ui.pane` |
| `overlays` | Points or fields drawn over the model | `scene.overlay` |
| `settings` | Your options | none |

## How it runs

Your `main.js` is a plain script in a Web Worker. It gets two things: `forge`, the API, and `console`, which shows in Settings, Extensions. There is no `import`, no `fetch` and no page.

A package never makes geometry. A feature type is a recipe that returns built-in shapes, and Forge builds them. That keeps every design valid and lets the person undo.

If someone removes your package, their design keeps its features, marked as needing it. Install it again and they come back.

## Tools

The packer lives in [Alloy's repository](https://github.com/mbaliga/Alloy). It checks the manifest, works out the `integrity` value and writes the file. It needs Node and nothing else.

```sh
git clone https://github.com/mbaliga/Alloy
cd Alloy/forge
node tools/pack-ext.mjs ../../spacer ../../spacer.alloyext
```

Next, [make a plugin](/alloy/first-plugin/).
