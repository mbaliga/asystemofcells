// asoc cell segments: tells screen readers which cell is chosen. The pages mark the chosen button with a class
// (.active or .is-active); this mirrors it into aria-pressed and keeps it in step. Nothing else changes.
(() => {
  const SEL = '.seg,.nooz-seg,.cseg'
  const sync = (b) => { const on = b.classList.contains('active') || b.classList.contains('is-active'); if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on)) }
  const prep = (g) => {
    if (g.dataset.cseg) return
    g.dataset.cseg = '1'
    if (!g.hasAttribute('role')) g.setAttribute('role', 'group')
    const label = g.previousElementSibling
    if (!g.hasAttribute('aria-label') && !g.hasAttribute('aria-labelledby') && label && /group-label|label/.test(label.className)) g.setAttribute('aria-label', label.textContent.trim())
    for (const b of g.querySelectorAll(':scope > button')) { if (!b.hasAttribute('type')) b.type = 'button'; sync(b) }
  }
  const scan = (root) => { if (root.matches && root.matches(SEL)) prep(root); root.querySelectorAll && root.querySelectorAll(SEL).forEach(prep) }
  const start = () => {
    scan(document)
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'attributes') { const b = m.target; if (b.parentElement && b.parentElement.matches(SEL)) sync(b) }
        else m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n))
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
})()
