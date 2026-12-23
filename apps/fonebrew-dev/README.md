# fonebrew.dev

A bench for Fonebrew's open files: check a run, draw a loop, make a theme, read the formats.

    node build.mjs            # writes dist/, nothing to install
    node --test test/*.test.mjs
    FONEBREW_DEV_LIVE=1 node build.mjs   # for the live site: lets search engines in

- `src/engine/` reads and writes the files. It follows the app's own code in `android-ide-core`, down to the wording and the bytes, and stays under GPL-3.0-or-later. Change it when the app changes.
- `src/docs/run-record.md`, `theme.md` and `network.md`, `src/schemas/`, and `src/samples/loops/` are copies from the app's repository, taken from its branch for the next build. Edit them there. `loop.md` was written here from the app's code.
- `src/samples/make-run.mjs` writes the made-up run the site opens with.
- The page keeps everything in the browser. There are no requests to other sites, no counting and no cookies.
