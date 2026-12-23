# Print

The online slicer at asoc.tools/print/. It slices in the browser: a model is never uploaded.

## Licence

Print is under the GNU Affero General Public License, version 3 or later (`LICENSE`), not under the PolyForm licence of
the rest of this repo, because it is built on OrcaSlicer's engine. That covers:

- everything in this folder, and `src/pages/print.astro`
- the engine and the printers' settings served from `public/print/`
- `scripts/print-profiles.py` and `scripts/print-profiles-check.mjs`
- as used by Print, the files it imports from `apps/asoc-com/src/scripts/prints/`: `parse.js`, `place.js`, `estimate.js`

The rest of the site stays under its own licence. The page links to this folder, which is how people get the source.

## What it is made of

| Part | From | Licence |
| --- | --- | --- |
| Slicing engine | [OrcaSlicer](https://github.com/OrcaSlicer/OrcaSlicer) 2.4.2, itself from Bambu Studio, PrusaSlicer and Slic3r | AGPL-3.0 |
| The engine's browser build and its calls | [orcaslicer-wasm](https://github.com/JoshTheDerf/orcaslicer-wasm) by JoshTheDerf | AGPL-3.0 |
| Printer, quality and filament settings | OrcaSlicer 2.4.2, `resources/profiles` | AGPL-3.0 |
| How a `.gcode.3mf` is laid out (`bambu.js`) and how presets are joined (`presets.js`) | worked out from OrcaSlicer and [CubbySlicer](https://github.com/JoshTheDerf/cubbyslicer) by JoshTheDerf | AGPL-3.0 |

The engine also holds Boost, CGAL, Eigen, GMP, MPFR, NLopt, libnoise, cereal, Clipper, Qhull, miniz and the other
libraries in OrcaSlicer's `deps_src`, each under its own licence there.

## Files

- `app.js`, `print.html`, `print.css`, `parts.js`, `glyphs.js`: the page
- `stage.js`: the 3D plate and the layers, in plain WebGL
- `gcode.js`, `path.worker.js`: reads G-code into layers
- `presets.js`: OrcaSlicer's presets for a printer, and the full settings for a slice
- `engine.js`: the only door to the engine; `engine.worker.js` and `pack.js` run it; `bambu.js` and `zip.js` write the file
- `sample.js`: the part on the plate when the page opens

## Building the engine again

See `engine-build/README.md`. The printers' settings are packed with:

    python3 -I scripts/print-profiles.py <OrcaSlicer>/resources/profiles public/print/printers
    node scripts/print-profiles-check.mjs public/print/printers
