# Themes

One folder per theme. Each gets a page at `/themes/<name>/`, which wears the theme, draws it in the apps from the files people download, and can color the whole site with it.

```
themes/<name>/
  colours.json     the shared color file: eight colors for light, eight for dark
  theme.json       name, version, author, license, summary, and one entry for each app's file
  files/           what people download
  page.json        headline, lead, social, opens ("light" or "dark"), note, shots, questions
  logo.svg         made by: node extensions/tools/logo.mjs themes/<name>
  card.png         made by: node extensions/tools/cards.mjs themes/<name>
  shots/  CHANGELOG.md  review.json
```

In `theme.json`, `app` is one of `clackpad`, `liftoff`, `fotoz`, `runout`, `fonebrew`, `fylz`, `brwzr`, `mail`, `typewright`. `state` is `released` when the app people have today reads the file, and `waiting` when that is still in a draft. `mode` is `light` or `dark` for a file that holds one half, and left out for one that holds both.

`node extensions/tools/themes.mjs` checks the colors, hashes the files and writes `store.json`. It refuses a theme with text under 4.5 to 1, or an accent under 3 to 1, in either half.

The six house themes (Brine, Loam, Orchid, Lichen, Kiln, Plainsight) also have a `recipe.json`. `node themes/build.mjs` writes their `colours.json`, `theme.json` and `files/` from it, and the three Clackpad packs in `extensions/clackpad/`. It checks every pair of colors the apps put together, and that the three accents stay apart for people with color blindness. Change the recipe, never the files it writes, then run it and `pnpm store:build`.

`_sample` is Pond, one of the site's own four, there to copy from. It is not listed. To look at its page, run `node extensions/tools/themes.mjs --samples`, build the site and open `/themes/_sample/`. Then run it again without `--samples` before you commit.

Ready means the same as for an extension: [the checklist](../extensions/MARKETING.md).
