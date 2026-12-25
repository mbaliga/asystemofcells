// The page from the package, unchanged, in a frame. Its native side is replaced by one that shows a copy instead of making it.
import html from '../../convert/pages/convert.html?raw'
import css from '../../convert/pages/convert.css?raw'
import core from '../../convert/pages/core.js?raw'
import page from '../../convert/pages/convert.js?raw'

const bridge = `window.clackpad={getConfig:async()=>({start:'last',places:'4',memory:'{"k":"weight"}'}),setConfig:async()=>true,clipboard:{write:async()=>true}};`
const script = (s) => () => `<script>${s.replace(/<\/script/g, '<\\/script')}</script>`

export default function (root, { name }) {
  const f = document.createElement('iframe')
  f.title = `${name}, working`
  f.setAttribute('sandbox', 'allow-scripts')
  f.style.cssText = 'display:block;width:100%;height:min(720px,82svh);border:0;border-radius:30px;background:#000'
  f.srcdoc = html.replace('<link rel="stylesheet" href="convert.css">', () => `<style>${css}</style>`)
    .replace('<script src="core.js"></script>', script(bridge + core)).replace('<script src="convert.js"></script>', script(page))
  root.append(f)
}
