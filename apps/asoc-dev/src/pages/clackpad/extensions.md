---
layout: ../../layouts/DocLayout.astro
title: Your first Clackpad extension
description: Build Sign-off, a small Clackpad extension that types your sign-off, quotes what you selected and finds a place on a map. Then put it on your phone.
---

You'll make **Sign-off**: a tab in the Tools Panel with three buttons and a colour theme. It takes about fifteen minutes. You can [download the finished one](/examples/clackpad/signoff.cpx) first and try it.

## 1. Start from the starter

```sh
git clone https://github.com/mbaliga/asystemofcells
cd asystemofcells
node extensions/sdk/create.mjs hello signoff --id com.example.signoff --name "Sign-off" --author "Your Name"
```

The id is permanent, so use a name you own. If you have no domain, `io.github.yourname.signoff` works.

You now have a folder with `extension.json`, an icon and a page. It already installs. The rest of this page replaces what is inside.

## 2. A button that types

An **action** is something the keyboard can do. A **tab** holds the buttons that run actions.

```json
"action": [
  { "id": "sign", "type": "insertText", "label": "Sign off", "template": "Warmly,\n{{config.name}}" }
],
"toolsTab": [
  { "id": "main", "title": "Sign-off", "icon": "So",
    "ui": [ { "type": "button", "label": "Sign off", "action": "sign", "primary": true } ] }
]
```

`{{config.name}}` comes from an option, which the person fills in once.

```json
"config": [ { "key": "name", "type": "text", "label": "Your name", "default": "Sam", "maxLength": 40 } ]
```

This needs no permission, because it reads nothing.

## 3. Let the person choose the tone

A `choice` option and two sections. The part that matches is typed and the other is dropped.

```json
"template": "{{#config.tone=warm}}Warmly{{/config.tone=warm}}{{#config.tone=plain}}Thanks{{/config.tone=plain}},\n{{config.name}}"
```

## 4. Use the selected text

`{{selection}}` is what the person has selected, read when they tap. It needs `typed:read`. Opening a map needs `uri:https`, and the template has to start with `https` written out.

```json
"permissions": ["typed:read", "uri:https"]
```

Leave a permission out and the check tells you which action needs it. Values that go into a link are encoded for you.

## 5. Add a theme

Save a theme from the [theme maker](/themes/maker/) as `themes/pond.json` in the folder and point to it.

```json
"theme": [ { "file": "themes/pond.json" } ]
```

## The whole file

```json file=clackpad/signoff/extension.json
```

Replace the icon with your own 64 by 64 PNG. Delete the starter's `pages` folder, since nothing uses it.

## 6. Check and pack

```sh
node extensions/sdk/validate.mjs signoff
node extensions/sdk/pack.mjs signoff signoff.cpx
```

`validate` lists every problem with the path to it, for example `contributes.action[1]: {{selection}} needs the "typed:read" permission`. `pack` prints the size and the `sha256` you'll need for the store.

## 7. Put it on your phone

1. Copy `signoff.cpx` to the phone.
2. Open Clackpad, then **Extensions**, then **From file**. Read the permissions and install.
3. Open Sign-off in the list and switch it on. Set your name.
4. In any text field open the Tools Panel. The new tab comes after the built-in ones.

If something goes wrong, **Safe mode: disable all** switches every extension off and keeps them installed.

## Next

- [Every key, action and limit](/clackpad/reference/)
- [What each permission means to the person](/safety/)
- [Get it listed](/publish/)
