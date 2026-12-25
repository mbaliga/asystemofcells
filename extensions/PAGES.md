# Pages

Put a `page.json` in `extensions/<app>/listing/<name>/` and the page exists at `/extensions/<app>/<name>/`. The version, size, permissions, license, change log and download come from the package. You write the words and bring the pictures.

The worked example is `clackpad/listing/send-to-obsidian/`. For a theme it is `themes/_sample/`.

| In `page.json` | |
|---|---|
| `headline` | What someone gets, 60 characters at most. The name is already in the bar |
| `lead` | What it adds, where, and what one tap does |
| `social` | 50 to 155 characters, for search results and shared links |
| `colors` | `ground`, `ink`, `accent`, `onAccent`, as `#RRGGBB`. Give each extension its own |
| `demo` | See below |
| `does` | Two to five of `{ "title", "text" }` |
| `why` | For each permission, the reason this extension needs it |
| `then` | Steps after installing, if there are any, such as where to choose the theme |
| `shots` | `{ "file", "alt", "caption" }`, files in `shots/` |
| `questions` | Three to six of `{ "q", "a" }` |

`CHANGELOG.md` sits in the package, or in the listing folder if the package should not carry it. `card.png` is made by `node extensions/tools/cards.mjs <app>/<name>`.

## The demonstration

The first screen has a working one. It loads after the page and shows the logo until then.

- **Clackpad:** `"demo": { "kit": "clackpad-panel", "text": "…", "options": ["mode"], "run": "sendTyped", "said": "…" }` builds the extension's own tab from its `extension.json` and runs its actions by the app's rules. `run` is the action whose result shows at the start. The kit does not run an extension's HTML pages.
- **Clackpad theme packs:** `"demo": { "kit": "clackpad-themes", "looks": [{ "id": "brine", "name": "Brine" }], "start": { "look": "brine", "mode": "dark" }, "said": "…" }` shows pictures of the real keyboard with keys that type. It needs `shots/<theme>-light.webp` and `shots/<theme>-dark.webp`, 1215 pixels wide, cut just below the suggestion strip.
- **Anything else:** write `listing/<name>/demo.js` with `export default function (element, item) { … }`. It may import its own CSS. `item` holds `name`, `app`, `version`, `manifest` and your `demo` object. Colors that must not change with the site theme go in variables whose names start with `--keep-`.

It has to work by touch, by mouse and by keyboard, send nothing anywhere, and say in `said` where it differs from the app.

Look at it: `pnpm dev`, or build and open the page at 360, 768 and 1440.

## When it shows

A page is built as soon as it has a `page.json`, and asks search engines to stay away. Once [the checklist](MARKETING.md) has nothing open, the store links to it and it joins the sitemap. Nobody switches that by hand.
