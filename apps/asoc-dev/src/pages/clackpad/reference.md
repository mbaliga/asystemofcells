---
layout: ../../layouts/DocLayout.astro
title: Clackpad extension reference
description: "Every key of clackpad-extension/1: the manifest, actions, template variables, tabs, options, fret styling, sandboxed pages and limits."
---

This describes `clackpad-extension/1`. A key that isn't listed here is an error. There is a [JSON Schema](/clackpad/schemas/extension.schema.json) for your editor, and `validate.mjs` has the last word.

## Manifest

| Key | Needed | Rule |
|---|---|---|
| `schema` | yes | `clackpad-extension/1` |
| `id` | yes | Lower case, two or more parts joined by dots, up to 64 characters. Permanent |
| `name` | yes | Up to 40 characters |
| `version` | yes | `1.0.0`, with an optional `-beta.1` |
| `author` | yes | Up to 60 characters |
| `description` | yes | One sentence, up to 140 characters |
| `minClackpad` | yes | The oldest build number that will do. [How to pick it](/versions/#the-app-it-needs) |
| `contributes` | yes | What it adds, below |
| `permissions` | | Up to 16. [The list](/safety/#clackpad) |
| `config` | | Options, below |
| `icon` | | A PNG in the package, up to 64 KB, 64 by 64 is best. The store needs one |
| `license`, `homepage` | | A short licence name; an `https` address |
| `i18n` | | `{ "es": { "name": "…", "description": "…" } }` |

## Actions

Each has an `id`, a `type` and usually a `label` of up to 40 characters. `"quick": true` with no tab of your own gives it a button in a tab made for you.

| `type` | Also takes | Does | Permission |
|---|---|---|---|
| `insertText` | `template` | Types into the field | |
| `openUri` | `uriTemplate` | Opens a link. Starts with the scheme written out | `uri:` and the scheme |
| `saveToFolder` | `folder`, `fileName`, `template`, `mode` | Writes a text file. `mode` is `create` or `append` | `folder:write` |
| `share` | `template`, `subject` | Opens the share sheet | |
| `copyToClipboard` | `template` | Copies | `clipboard` |
| `launchExtensionPage` | `page` | Opens a page from the package | |
| `openSettings` | | Opens the extension's own options | |

To switch between new files and appending from an option, use `appendWhen` in place of `mode`: `{ "config": "mode", "in": ["daily"] }`.

## Template variables

| Write | Get | Permission |
|---|---|---|
| `{{typed}}` | The selection, or the whole field if nothing is selected | `typed:read` |
| `{{selection}}` | The selection | `typed:read` |
| `{{clipboard}}` | What is on the clipboard | `clipboard` |
| `{{title}}` | The first line of the text, or `Note` and the date | |
| `{{date}}` `{{time}}` `{{datetime}}` | `2026-01-31`, `14:05`, both | |
| `{{config.key}}` | An option's value | |
| `{{param.key}}` | A value the button passed | |

**Sections** keep or drop part of a template. `{{#config.key}}…{{/config.key}}` keeps it when the option is on or filled in. `{{#config.key=value}}…{{/config.key=value}}` keeps it for one choice. `{{^config.key}}…{{/config.key}}` is the opposite.

Values are put in once and never read again, so text that contains `{{typed}}` stays as it is. In a link they are percent-encoded. In a file name, characters that aren't allowed become spaces.

If an action needs text and there is none, it stops and nothing is sent.

## Tabs

`toolsTab` holds up to 4. `title` is up to 14 characters and `icon` is up to 4 characters of text. `ui` is up to 60 of these.

| `type` | Takes |
|---|---|
| `text` | `text`, `style`: `title`, `body` or `caption` |
| `button` | `label`, `action`, `params`, `primary` |
| `row` | `children`: up to 3 buttons |
| `list` | `items`: up to 24 of `{ label, action, params }` |
| `field` | `config`, `label`, `empty`. Shows an option; a tap opens it in Settings |
| `divider` | |

## Options

Up to 24, in `config` or in `settingsPage.fields`. Each has a `key`, a `type` and a `label`.

| `type` | Also takes |
|---|---|
| `toggle` | `default` |
| `choice` | `options`: `{ value, label }`, `default` |
| `text` | `default`, `maxLength` up to 500, `template: true` to allow `{{date}}` and the like |
| `number` | `default`, `min`, `max` |
| `color` | `default` |
| `folder` | The person picks it. No default |

## Themes

`theme` holds up to 4, each `{ "file": "themes/x.json" }` or `{ "pack": { … } }`. [The format](/clackpad/themes/).

## Words on the frets

`suggestionSurface` styles the bars between the key rows. The keyboard supplies the words. Your extension never sees them. It needs `suggestions:surface`.

| Key | Values | If left out |
|---|---|---|
| `surface` | `frets` | required |
| `maxCandidates` | 1 to 5 | 3 |
| `placement` | Which bars, from `[0, 1, 2]` | all three |
| `layout` | `above-next-letter`, `even` | `above-next-letter` |
| `look` | `plate`, `text` | `plate` |
| `gesture` | `tap`, `flick-up`, `both` | `tap` |
| `colorRole` | `text`, `accent`, `dim` | `text` |
| `fontSize` | 8 to 18 | 12 |
| `keepStrip`, `showOnLandscape` | `true`, `false` | `true` |
| `fromConfig` | Ties any of these to an option | |

## Pages

A page is an HTML file from the package, opened by `launchExtensionPage`. It runs in its own screen, away from the keyboard. Put scripts in a `.js` file, because inline scripts are blocked. It has no network except what it asks for here.

```js
const { name } = await clackpad.getConfig()
await clackpad.setConfig('name', 'Sam')
await clackpad.toast('Saved')
```

| Call | Permission | Needs a tap |
|---|---|---|
| `getConfig()`, `setConfig(key, value)`, `toast(text)` | | |
| `runAction(id, params)` | | yes |
| `notes.create({ title, body })` | `notes:write` | yes |
| `clipboard.read()`, `clipboard.write(text)` | `clipboard` | yes |
| `net.fetch(url)` | `net:` and the host | yes |

`net.fetch` is a GET over `https`, up to 1 MB, and gives `{ status, text }`. A tap counts for a second and a half. An action run from a page gets no typed text.

## Limits

| | |
|---|---|
| Package | 5 MB, 200 entries, 16 MB unpacked |
| Template | 4,000 characters, 100,000 once filled in |
| Link | 8,000 characters once filled in |
| Not allowed inside | Programs, libraries, other zips, links to files outside the folder |
