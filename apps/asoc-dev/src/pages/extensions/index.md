---
layout: ../../layouts/DocLayout.astro
title: Extensions
description: What Clackpad and Alloy Forge extensions have in common, how they differ, and how to pick.
---

An extension is a zip with a manifest at its root. The manifest says what it adds and what it needs to be allowed to do. The person sees that list before anything is installed.

## Two hosts

| | [Clackpad](/clackpad/extensions/) | [Alloy Forge](/alloy/first-plugin/) |
|---|---|---|
| File | `.cpx` | `.alloyext` |
| Manifest | `extension.json` | `alloy-extension.json` |
| Written in | JSON, plus optional sandboxed pages | JSON and one JavaScript file |
| Adds | Tools Panel tabs, actions, themes, fret styling | Shapes, checks, analyses, importers, exporters, AI tools, panes |
| Runs | Nothing in the keyboard. The host does what the JSON describes | In a Web Worker with no page access |
| Size | 5 MB, 200 entries | 24 MB, 256 files |
| Install | Extensions, From file or Browse | Settings, Extensions, file or address |

## What they share

- **The id is for life.** It is written backwards like a domain, `com.example.signoff`, and it names the extension's saved settings. Pick one you control.
- **The version is three numbers.** Never publish different bytes under a number you have used. [More on versions](/versions/).
- **Permissions come first.** Ask for the fewest you can. [What each one allows](/safety/).
- **The person can switch it off** at any time without losing what it made. Clackpad installs switched off; Forge switches a package on for the design that is open.
- **A licence is stated.** [Which to choose](/licences/).

## The smallest one of each

Clackpad, a button that types a line:

```json
{
  "schema": "clackpad-extension/1",
  "id": "com.example.hello",
  "name": "Hello",
  "version": "1.0.0",
  "author": "Your Name",
  "description": "One button that says hello.",
  "minClackpad": 50,
  "contributes": {
    "action": [{ "id": "hi", "type": "insertText", "label": "Say hello", "template": "Hello!", "quick": true }]
  }
}
```

Alloy Forge, a look for an enclosure:

```json file=alloy/pond-style/alloy-extension.json
```

## Other apps

Fonebrew has a design for small scripts and nothing to run yet. Fylz takes new [file viewers](/fylz/) as source, built into the app. The rest are on the [apps page](/apps/), with the reason where an app takes nothing.
