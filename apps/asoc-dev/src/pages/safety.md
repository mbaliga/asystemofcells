---
layout: ../layouts/DocLayout.astro
title: Permissions and safety
description: Every permission a Clackpad or Alloy Forge extension can ask for, what the person sees, and what no extension can do.
---

An extension can do what its manifest lists and nothing else. The person reads the list before installing.

## Clackpad

| Permission | Lets it | The person reads |
|---|---|---|
| `typed:read` | Use the text you typed or selected, in an action you tap | Reads the text you just typed, when you tap its button |
| `clipboard` | Read or write the clipboard, on a tap | Reads or writes the clipboard, when you tap |
| `notes:write` | Create a note from a page | Creates notes in Notes |
| `folder:write` | Write files into one folder you pick | Writes files to a folder you choose |
| `uri:obsidian`, `uri:logseq`, `uri:https`, `uri:mailto`, `uri:geo` | Open that kind of link | Opens those links in other apps |
| `net:api.example.com` | Fetch from that one host, from a page | Connects to that host, pages only |
| `suggestions:surface` | Style the words shown on the frets | Shows suggestions on the fret bars |

An update that asks for more than the installed version arrives switched off. Typed text moves only on a tap. In password, incognito and never-learn fields the keyboard reads nothing, and any action that needs text refuses.

**No Clackpad extension can** run code in the keyboard, read what you type as you type it, see another extension or your files, open an `intent:` or `file:` link, or work in the background.

## Alloy Forge

| Permission | Lets it |
|---|---|
| `doc.read` | Read the design: parameters, features, bodies, board data |
| `doc.ops` | Edit the design through checked steps that can be undone |
| `geometry.read` | Read the built shapes |
| `checks` | Add rows to the scorecard |
| `agent.tools` | Give the AI assistant new tools |
| `loop` | Add steps to the design loop |
| `storage` | Keep its own settings |
| `ui.pane` | Show a pane, sandboxed, with no network |
| `scene.overlay` | Draw over the 3D view |
| `compute.gpu` | Run on your GPU |
| `compute.remote` | Reach the runner you entered in Settings |
| `network:api.example.com` | Reach that one host |

A package that stays in the first seven rows installs as a **plugin**. Any of the last five makes it an **extension**, and the install screen says so. You don't choose; the permissions do.

Forge removes network and storage from the worker before your code starts. That is a strong fence and not a wall: a worker shares the page's origin, so people should install packages from someone they trust. The app says the same.

## Themes

Theme files hold data only. No app runs script from one, follows a link in one or loads a font from one. Clackpad packs may carry two images. Files over the size limit are refused before they are read.

## Writing for trust

- Say in the description what your extension sends, saves or opens. Reviewers read the manifest next to it.
- Don't declare a permission for later. Add it with the version that uses it.
- Never put a key, token or address of a private server in a package. Anyone can unzip it.
- If your page fetches something, name the service. Analytics, ad hosts and link shorteners are refused in review.

Found a way past one of these fences? [Tell us](https://www.asystemofcells.com/contact/) before you tell everyone.
