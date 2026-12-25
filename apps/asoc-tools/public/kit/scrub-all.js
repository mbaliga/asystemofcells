// asoc.tools: every number box on a page can be dragged sideways to change it, as in Figma (the shared cell field in
// cells-field.js does the work; this only marks the boxes). Load after cells-field.js. A box that sets its own
// data-scrub keeps it; boxes added later by a tool's own code are marked as they appear.
(() => {
  const mark = (root) => {
    const boxes = root.matches && root.matches('input[type="number"]') ? [root] : root.querySelectorAll ? root.querySelectorAll('input[type="number"]') : []
    let any = false
    for (const i of boxes) if (!i.hasAttribute('data-scrub')) { i.setAttribute('data-scrub', ''); any = true }
    if (any && window.CellsField) window.CellsField.scan(root)
  }
  const start = () => {
    mark(document)
    new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => n.nodeType === 1 && mark(n)) }).observe(document.body, { subtree: true, childList: true })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
})()
