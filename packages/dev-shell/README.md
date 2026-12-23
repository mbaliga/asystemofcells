# The .dev shell

The look and behaviour that asystemofcells.dev and fonebrew.dev share. Two files, no dependencies, no build step:

- `shell.css`: colour, type, the path, the file list, code, the command line.
- `shell.js`: the command line, one-key shortcuts, themes, copy buttons. A module. Pages work without it.

It is not a workspace package on purpose, so using it never touches the lockfile. Import it by path or copy both files.

## Markup

```html
<html lang="en" data-theme="dark">
<body class="sh">
  <a class="skip" href="#main">Skip to the page</a>
  <header class="sh-top">
    <nav class="sh-path" aria-label="Path"><a href="/" data-home>fonebrew.dev</a><i>/</i><a href="/loops/">loops</a><i>/</i><b aria-current="page">format.md</b></nav>
    <div class="sh-acts"><a href="/loops/format.md">raw</a><button type="button" data-mode-switch>light/dark</button></div>
  </header>
  <nav class="sh-tree" id="files" aria-label="Files">
    <a class="root" href="/">fonebrew<b>.dev</b></a>
    <p>guides</p>
    <ul><li><a href="/start/">start.md</a></li>
        <li><a href="/loops/" aria-current="page">loops/</a><ul class="heads"><li><a href="#run">Run one</a></li></ul></li></ul>
  </nav>
  <main id="main"><article class="doc">...</article></main>
  <footer class="sh-foot">...</footer>
  <div class="sh-out" id="sh-out" hidden></div>
  <div class="sh-line" role="search">
    <button class="sh-ls" type="button" aria-expanded="false" aria-controls="files">ls</button>
    <label for="sh-in" aria-hidden="true">&gt;</label>
    <input id="sh-in" type="text" role="combobox" aria-expanded="false" aria-controls="sh-list" aria-autocomplete="list" aria-label="Find a page, a file or a command" placeholder="find a page or a file" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" />
    <span class="sh-where"></span>
    <button class="sh-help" type="button" aria-label="Commands">?</button>
  </div>
  <script type="application/json" id="sh-config">{ "index": "index.json", "grep": "grep.json", "raw": "loops/format.md", "source": "https://github.com/...", "prev": "start/", "next": "runs/", "themes": [] }</script>
</body>
```

`themes` is a list of house colour files. The first one is the site's own colours. The module exports `run`, `wear`, `mode`, `copy` and `numbered`, and fires `sh:colours` on `document` when colours change.

`index.json`: `{ "pages": [{ "p": "loops/format.md", "u": "loops/format/", "t": "Title", "h": [["slug", "Heading"]] }], "files": [{ "p": "examples/a.json", "what": "Theme file" }] }`. A zip gets `"bin": true`.
`grep.json`: `{ "loops/format.md": [[12, "the text of line 12"], [14, "Heading", "slug"]] }`.

On a page: `data-run="theme pond"` on a button runs a command. `data-cat="examples/a.json"` opens a file above the command line.
