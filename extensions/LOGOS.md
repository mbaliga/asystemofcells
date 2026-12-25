# Logos

Apps are tiles. Extensions are cells. The outline is the house cell, the same one as the theme button on every page, so an extension is never mistaken for an app.

1. Copy `tools/templates/logo.svg` to `listing/<name>/logo.svg`.
2. Draw one idea inside the 330 square: the thing it does, not the app it is for. At most three colors and the ground.
3. Delete the guides.
4. `node extensions/tools/logo.mjs <app>/<name>` checks it and writes `logo@2x.png` (1100 pixels).
5. `node extensions/tools/logo.mjs --sheet logos.png` puts every logo side by side at 96, 64 and 32 pixels, on light and on dark. Look at the 32.

Rules the tool holds you to: a 550 by 550 canvas, the cell outline, shapes only (no bitmap, no live text), nothing linked from outside, 24 KB at most.

Rules it can't check:

- Nothing thinner than 18, or it is gone at 32 pixels.
- Never another company's mark, or something that could pass for it, even when the extension works with their app. Draw the action.
- The ground belongs with the page's colors.
- The logo works without color. Look at it in gray.

**Inside a Clackpad package**, `icon.png` comes from the same master: add `--icon` to step 4. It is 256 pixels and must stay under 64 KB. That changes the package, so it goes out with a new version.

**A theme's logo is not drawn by hand.** `node extensions/tools/logo.mjs themes/<name>` makes it from the theme's colors.
