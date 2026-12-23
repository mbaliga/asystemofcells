---
layout: ../layouts/DocLayout.astro
title: Fylz
description: The file manager opens each kind of file with a small viewer plugin. You can add one in the source. Reading the shared colour file is written and not in a release yet.
app: fylz
---

Fylz doesn't load plugins from outside. New viewers are added to [its repository](https://github.com/mbaliga/Fyl-Manager), which is open source under Apache 2.0, and ship with the app.

## A viewer has two parts

A **descriptor** says which files it can open and how sure it is. A **view** is loaded only when needed.

```ts
export const fooPlugin: FormatPlugin = {
  id: 'foo',
  name: 'Foo',
  maxLevel: 3,
  sizeLimits: { view: 64 * 1024 * 1024 },
  formats: ['foo'],
  match(info, head) {
    return info.detected === 'application/x-foo' ? { confidence: 0.9, level: 3, label: 'Foo viewer' } : null
  },
  load: () => import('./view').then((m) => m.default),
}
```

| Confidence | Use it for |
|---|---|
| 0.9 | A viewer made for that format |
| 0.6 | General text or code |
| 0.01 | The hex view that opens anything |

## Rules

- Check the size before you read the whole file.
- No network, and never run what is in a file.
- Take colours from the `--fv-` variables.
- Do heavy work in a worker.
- Add a small sample file and a test that opens it.

The full guide is `viewer/docs/WRITING_A_PLUGIN.md` in the repository. The sample above follows it and wasn't built here.

## Themes

Fylz will read the [shared colour file](/themes/#the-shared-colour-file). It is [written](https://github.com/mbaliga/Fyl-Manager/pull/42) and not in a release yet.

```json file=shared/pond.json
```

1. Open **Settings**, then **Appearance**, then **Theme file**, and pick the file.
2. Fylz shows both halves and the whole text. Tap **Use it**.

Light or dark follows the choice above it in Settings. All eight keys are needed for both. If one is missing or isn't a colour, Fylz names it and changes nothing. If text would be hard to read it says so, and still lets you use the file.

**Back to Fylz's own colours** takes it off. Home-screen widgets keep the phone's colours.
