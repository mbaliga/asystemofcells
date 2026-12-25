# Tests

    node --test apps/asoc-dev/test/examples.test.mjs   # the examples, the theme maker, the app list
    node apps/asoc-dev/test/links.mjs                  # after a build: links inside the site
    node apps/asoc-dev/test/write-examples.mjs         # rewrite the example themes after changing the theme maker

The Clackpad examples run through the SDK in `extensions/sdk`, which is the app's own.

The other apps' checks live in their repositories, in Kotlin and JavaScript, so they are not run here. On 23 December 2026
the theme maker's files (every preset and 300 random palettes, 2,674 files) were run through the real theme code of
Clackpad, Liftoff, Fotoz, Fonebrew and Typewright with none refused, and a broken file for each app was refused. The Forge
packages were loaded, run and resolved with Forge's own loader and worker host. The AHAP sample went through HAfx's
importer and exporters. After changing `src/lib/theme-maker.js` or one of those examples, do that again.
