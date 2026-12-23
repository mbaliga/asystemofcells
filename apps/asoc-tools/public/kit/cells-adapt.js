// asoc.tools: joins a generator's own read-outs to the shared cell sliders. sync-static turns each
// "label + read-out + range" row into a cell slider and keeps the generator's read-out, hidden, beside it. The number
// on the slider then shows that read-out as the generator formats it (135°, 1.0×), typing is read back on the same
// scale, and when the generator changes a value itself (a preset, randomise) the slider follows.
(() => {
  const num = (s) => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(s)); return m ? Number(m[0].replace(',', '.')) : NaN }
  const join = () => {
    for (const input of document.querySelectorAll('input[type="range"][data-cells]')) {
      const val = input.closest('.cf') && input.closest('.cf').querySelector('.val[hidden]')
      if (!val || input.cfJoined) continue
      input.cfJoined = true
      const shown = num(val.textContent), v = Number(input.value)
      const k = Number.isFinite(shown) && shown !== 0 && v !== 0 ? v / shown : 1
      input.cfShow = (x) => (Number(x) === Number(input.value) && val.textContent.trim()) || String(x)
      input.cfRead = (s) => num(s) * k
      const sync = () => input.cf && input.cf.refresh()
      new MutationObserver(sync).observe(val, { childList: true, characterData: true, subtree: true })
      // a generator that sets .value without touching the read-out still moves the slider on its next redraw
      input.addEventListener('change', sync)
      sync()
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(join)); else setTimeout(join)
})()
