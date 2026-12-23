// The asystemofcells look for Clackpad's web tools. sync-clackpad-studio.mjs calls this on every sync, so a fresh copy
// from the Clackpad repo comes out dressed. The look itself lives in apps/asoc-com/public/clackpad/studio-look/, which a
// sync never touches: studio.css (everything you see), studio.js and classic.js (the controls), cells.js (choices drawn as
// cells) and field.css + field.js (the plain Hyle slider and the numbers you drag, copied from asoc.tools' kit/cells-field).
// What the tools do (settings, saving, files, the keymap rules, the keyboard engine) stays exactly as the Clackpad repo has it.
// Every replacement below must match exactly once. When the source changes, the sync stops and names the line to update here.

const swap = (text, pairs, label) => {
  for (const [from, to] of pairs) {
    const n = text.split(from).length - 1
    if (n !== 1) throw new Error(`${label}: expected this once, found it ${n} times: ${JSON.stringify(from.slice(0, 140))}. The source changed, so update scripts/clackpad-studio-look.mjs`)
    text = text.split(from).join(to)
  }
  return text
}
/** Replace everything from the first `a` up to (not including) the next `b`. */
const span = (text, a, b, to, label) => {
  const i = text.indexOf(a), j = i < 0 ? -1 : text.indexOf(b, i)
  if (j < 0) throw new Error(`${label}: could not find ${JSON.stringify(a)} … ${JSON.stringify(b)}. The source changed, so update scripts/clackpad-studio-look.mjs`)
  return text.slice(0, i) + to + text.slice(j)
}

const LOOK = '../studio-look/'
const head = (title, desc) => `<meta name="description" content="${desc}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../kit/story.css">
<link rel="stylesheet" href="${LOOK}field.css">
<link rel="stylesheet" href="${LOOK}studio.css">
<script src="../../kit/theme.js"></script>
`
const mark = (name) => `<a class="home" href="../"><img src="../../logos/clackpad.webp" alt=""><span>Clackpad <span class="thin">${name}</span></span></a>`
const files = `<label class="txt" for="fileImport">Open<span class="lg"> a file</span></label>
  <input type="file" id="fileImport" class="sr" accept="application/json,.json" aria-label="Open a Clackpad settings file">
  <button class="go sm" id="btnExport" type="button" aria-label="Save the settings as a file">Save<span class="lg"> the file</span></button>`
const foot = `<footer class="foot pad"><a href="../../">asystemofcells</a><nav aria-label="Clackpad"><a href="../privacy/">privacy</a><span>/</span><a href="../terms/">terms</a><span>/</span><a href="../../contact/">contact</a></nav></footer>

`
const info = (label, text) => `<span class="i"><button type="button" aria-expanded="false" aria-label="${label}">i</button><span>${text}</span></span>`

const STUDIO = `<a class="skip" href="#tabpanels">Skip to the controls</a>
<header class="bar pad">
  ${mark('Studio')}
  <span class="sp"></span>
  ${files}
</header>

<main class="studio-wrap pad">
  <h1 class="sr">Clackpad Studio: design your own Clackpad keyboard</h1>
  <div class="side">
    <div id="tabbar"></div>
    <p class="others"><a href="classic.html">Settings as a list</a><a href="/clackpad/extension-studio/">Extension Studio</a></p>
  </div>
  <div class="work">
    <div class="board">
      <iframe id="kbPreview" title="Your keyboard, live. It is drawn by Clackpad's older engine, so the installed app can look slightly different."></iframe>
      <div class="preview-loading" id="previewLoading">Loading the keyboard</div>
    </div>
    <p class="cap"><b id="activeProfileLabel"></b><span>Drawn by Clackpad’s older engine${info('About this picture', 'The installed app draws its keys with a newer engine that cannot run in a browser, so small details can look different on your phone. Your settings mean the same in both, with one exception: the newer engine ignores Wipe to delete, a choice under Horizontal Swipe in the list of every setting.')}</span></p>
    <div id="tabpanels"></div>
  </div>
</main>
<p class="status" id="status" hidden></p>
${foot}`

const CLASSIC = `<header class="bar pad">
  ${mark('Settings')}
  <span class="sp"></span>
  ${files}
</header>

<main class="list-wrap pad">
  <div class="hero">
    <h1>Every Clackpad setting</h1>
    <p>Change what you like, save the file, then open it on your phone under Settings, Backup & Restore, Load configuration from file.${info('About this page', 'Everything stays in this browser until you save a file. Nothing is uploaded. One choice does nothing in the newest app: Wipe to delete, under Horizontal Swipe.')}</p>
    <p class="others"><a href="./">Studio, with the live keyboard</a></p>
  </div>
  <div class="who">
    <label class="line"><span>Profile</span><select id="profileSelect"></select></label>
    <label class="line"><span>Name</span><input type="text" id="profileName" placeholder="Profile name"></label>
    <div class="acts"><button class="btn" id="btnNew" type="button">New</button><button class="btn" id="btnDup" type="button">Duplicate</button><button class="btn danger" id="btnDel" type="button">Delete</button></div>
  </div>
  <div class="searchbar"><input type="search" id="search" placeholder="Find a setting" aria-label="Find a setting" autocomplete="off"><p class="status" id="status" role="status"></p></div>

  `

export function dressStudio(html) {
  const at = 'studio.html'
  html = swap(html, [
    ['<html lang="en">', '<html lang="en" data-theme-bits="all">'],
    ['width=device-width, initial-scale=1.0', 'width=device-width,initial-scale=1'],
  ], at)
  html = span(html, '<style>', '</head>', head('', 'Design your own Clackpad keyboard in the browser: colors, key shapes, light, layers and shortcuts, on the live keyboard.'), at)
  html = span(html, '<header class="top">', '<div class="toast"', STUDIO, at)
  return swap(html, [
    ['<script src="shared/profiles.js"></script>', `<script src="${LOOK}cells.js"></script>\n<script src="${LOOK}field.js"></script>\n<script src="shared/profiles.js"></script>`],
    ['</script>\n</body>', `</script>\n<script src="${LOOK}studio.js"></script>\n</body>`],
    // where a browser won't let the page reach into its own frame, the controls still work
    ['\nbootPreviewFrame();', "\ntry { bootPreviewFrame(); } catch (e) { previewLoadingEl.textContent = 'This browser cannot show the live keyboard here. Your changes are still kept.'; }"],
  ], at)
}

export function dressClassic(html) {
  const at = 'index.html'
  html = swap(html, [
    ['<html lang="en">', '<html lang="en" data-theme-bits="all">'],
    ['<title>Clackpad Config Builder</title>', '<title>Clackpad: every setting</title>'],
    ['width=device-width, initial-scale=1.0', 'width=device-width,initial-scale=1'],
  ], at)
  html = span(html, '<style>', '</head>', head('', 'Every Clackpad setting in one list. Change it here, save a file, open it on your phone.'), at)
  html = span(html, '<header class="top">', '<div id="sections">', CLASSIC, at)
  html = span(html, '<footer>', '<div class="toast"', `</main>\n${foot}`, at)
  // the old wrapper closed just before the footer; <main> closes there now
  html = swap(html, [[`</div>\n\n</main>\n${foot}`, `</main>\n${foot}`]], at)
  return swap(html, [
    ['<script src="shared/profiles.js"></script>', `<script src="${LOOK}cells.js"></script>\n<script src="${LOOK}field.js"></script>\n<script src="shared/profiles.js"></script>`],
    ['</script>\n</body>', `</script>\n<script src="${LOOK}studio.js"></script>\n</body>`],
  ], at)
}

export function dressExtension(html) {
  const at = 'extension-studio.html'
  html = swap(html, [
    ['<html lang="en">', '<html lang="en" data-theme-bits="all">'],
    ['<h1>Clackpad Extension Studio</h1>', '<a class="home" href="../"><img src="../../logos/clackpad.webp" alt=""><h1>Clackpad <span class="thin">Extension Studio</span></h1></a>'],
    ['<header>', '<header class="bar pad">'],
  ], at)
  return span(html, '<style>', '</head>', `<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../kit/story.css">
<link rel="stylesheet" href="${LOOK}extension.css">
<script src="../../kit/theme.js"></script>
`, at)
}

/** Order, words and sizes of the Layers tab. The keymap code itself is untouched. */
export function dressLayers(js) {
  return swap(js, [
    // its own styles stay out; studio.css has them
    ['let stylesDone = false;', 'let stylesDone = true;   // dressed by studio-look/studio.css'],
    // reading order: layers, what is saved, the board, its keys, this layer, the file
    ["const hostMain = el('div');\n", "const hostMain = el('div');\n    const hostFile = el('div', 'km-file');\n"],
    ['root.appendChild(hostTop); root.appendChild(statusBar); root.appendChild(hostMain);', 'root.appendChild(hostTop); root.appendChild(statusBar); root.appendChild(hostMain); root.appendChild(hostFile);'],
    ["hostTop.innerHTML = '';\n", "hostTop.innerHTML = ''; hostFile.innerHTML = '';\n"],
    ['hostTop.appendChild(paintTop());', '(S.draft ? hostFile : hostTop).appendChild(paintTop());'],
    ["const meta = el('div', 'km-bar');", "const mine = el('div', 'km-mine'), meta = el('div', 'km-bar');"],
    ['box.appendChild(meta);\n      if (menuOpen) box.appendChild(paintLayerMenu(L));', 'mine.appendChild(meta);\n      if (menuOpen) mine.appendChild(paintLayerMenu(L));'],
    // the key you are changing comes straight after the board, the row and key tools after that
    ['box.appendChild(ctl);\n\n      box.appendChild(paintPalette());\n      return box;', 'box.appendChild(paintPalette());\n      box.appendChild(ctl);\n      box.appendChild(mine);\n      return box;'],
    ['if (S.mode) box.appendChild(paintModeBar());\n        return box;', 'if (S.mode) box.appendChild(paintModeBar());\n        box.appendChild(mine);\n        return box;'],
    // the board is a keyboard: it fits its keys to the screen, and the bevels turn at the middle
    ["'repeat(' + cols + ', minmax(44px, 1fr))'", "'repeat(' + cols + ', minmax(0, 1fr))'"],
    ["'calc(' + cols + ' * 76px)'", "'calc(' + cols + ' * 92px)'"],
    ["const b = el('button', 'km-cell' + (g.cls", "const b = el('button', 'km-cell' + (c >= cols / 2 ? ' r' : '') + (g.cls"],
    // words
    ["mk('Key +',", "mk('Add key',"], ["mk('Key −',", "mk('Remove key',"], ["mk('Row +',", "mk('Add row',"], ["mk('Row −',", "mk('Remove row',"],
    ["'Advance after each key'", "'Go to the next key by itself'"],
    ["tx('button', 'btn small', 'Layer ⋯')", "tx('button', 'btn small', 'More for this layer')"],
    ["tx('button', 'km-chip', '+ Layer')", "tx('button', 'km-chip', 'Add a layer')"],
    ["tx('label', 'km-lbl', 'Name'); nmLbl.htmlFor = 'km-layer-name'", "tx('label', 'km-lbl', 'Layer name'); nmLbl.htmlFor = 'km-layer-name'"],
    ["el('button', 'btn small', 'Export')", "el('button', 'btn small', 'Save the keymap')"],
    ["el('button', 'btn small', 'Import')", "el('button', 'btn small', 'Open a keymap')"],
    ["'No keymap yet. Start from an example or import one.'", "'Hold one key and the rest become something else: numbers, symbols, whatever you put there.'"],
    ["const nt = tx('p', 'field-note', '▽ transparent   ✕ disabled   dashed = no key'); nt.style.whiteSpace = 'pre-wrap'; box.appendChild(nt);", '// the three special keys in the picker say what they do, so no line of signs here'],
    ["'Transparent ▽', 'Transparent'", "'▽ Key below', 'Transparent, uses the key below'"], ["'Disabled ✕', 'Disabled'", "'✕ Does nothing', 'Does nothing'"], ["'No key', 'No key', 'pin:'", "'Empty', 'No key', 'pin:'"],
    ["'Layers for the Clackpad keyboard. The preview on the left does not show them.'", "'Up to eight layers, each its own set of keys. The board here is the picture of them: the live keyboard in the other sections does not draw layers. They work upright, and sideways when they are small enough to fit.'"],
  ], 'shared/layers-panel.js')
}
