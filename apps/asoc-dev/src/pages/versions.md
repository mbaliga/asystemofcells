---
layout: ../layouts/DocLayout.astro
title: Versions
description: How formats and your own files are numbered, and what happens when an old app meets a new file.
---

Two numbers matter: the version of the format, which we set, and the version of your file, which you set.

## Formats

Each format names itself and its version inside the file.

| Format | Written as |
|---|---|
| Clackpad extension | `"schema": "clackpad-extension/1"` |
| Clackpad theme | `"format": "clackpad-theme/1"` |
| Clackpad layout | `"schema": "clackpad-keymap/1"` |
| Alloy Forge package | `"forgeApi": "^1.0"` |
| Liftoff theme | `"format": "liftoff-theme", "formatVersion": 1` |
| Fonebrew extension | `"format": "fonebrew-extension", "formatVersion": 1` |
| Typewright theme | `"format": "typewright-theme", "version": 1` |
| Shared colour file | `"version": 1` |

A version `1` file stays readable. New optional keys can appear under the same number. If the meaning of a key has to change, the number goes up and older apps refuse the file with a clear message instead of guessing.

Apps differ on keys they don't know. Clackpad extensions and Alloy Forge refuse them, so a typing mistake shows up at once. Theme files and Clackpad layouts keep going, and Clackpad warns.

## Your extension

`1.4.2` is major, minor, patch.

- **Patch**: a fix that changes no behaviour.
- **Minor**: a new button, option or tab. A new permission is at least this.
- **Major**: an option now means something else, or is gone.

Never put different bytes under a number you have published. Stores compare a hash, so a changed file with an old number fails to install. Keep old packages up for people on older apps.

Renaming an option's `key` loses what people had set. Keep the key and change the label.

## The app it needs

**Clackpad** uses `minClackpad`, a build number. Set it to the oldest build that has everything you use, not to the newest. `50` covers everything on this site. `51` is needed for the extra fret options.

```sh
node extensions/sdk/validate.mjs my-ext --host-version 50
```

**Alloy Forge** uses `forgeApi`. `"^1.0"` means any 1.x host. The current API is 1.0.
