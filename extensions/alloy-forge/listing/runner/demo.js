// Alloy Runner's demonstration: the steps between pressing run and a result, with the consent list Forge shows before anything is sent.
// Nothing is sent from this page. The parts, sizes and answer are an example, and the line under it says so.
import './demo.css'

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
const PARTS = [['Shell', 4514], ['Cap', 1070]]
const STEPS = ['Sending the design', 'Meshing with Gmsh', 'Solving with Elmer', 'Fetching the result']

export default function mount(root) {
  const box = make('div', 'rn'), top = make('p', 'rn-where'), body = make('div', 'rn-body'); body.setAttribute('aria-live', 'polite')
  const label = make('label', 'sr', 'Address of your runner'), addr = make('input'); addr.id = 'rn-a'; label.htmlFor = 'rn-a'; addr.value = 'http://localhost:8088'; addr.spellcheck = false; addr.autocomplete = 'off'; addr.inputMode = 'url'
  top.append(make('span', '', 'Runner'), label, addr); box.append(top, body); root.append(box)
  const button = (t, main, f) => { const b = make('button', main ? 'main' : '', t); b.type = 'button'; b.onclick = f; return b }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let run = 0
  const put = (...e) => { body.textContent = ''; body.append(...e) }
  const keep = (f) => { f(); body.querySelector('button')?.focus({ preventScroll: true }) } // the pressed button is gone, so the next one takes over

  const start = () => put(make('p', 'rn-say', 'Strength, solved on your own computer.'), button('Run', true, () => keep(ask)))
  function ask() {
    const list = make('dl'); for (const [n, t] of PARTS) list.append(make('dt', '', n), make('dd', '', `${t.toLocaleString('en')} triangles`))
    const row = make('p', 'rn-row'); row.append(button('Send', true, () => keep(work)), button('Cancel', false, () => keep(() => put(make('p', 'rn-say', 'Nothing was sent.'), button('Run again', true, () => keep(ask))))))
    put(make('p', 'rn-say', `Send this design to ${addr.value.trim() || 'your runner'}?`), list, make('p', 'rn-note', 'The walls of the case, its materials, mounts and loads. Not your name, your other designs or any AI key.'), row)
  }
  function work() {
    const id = ++run, ul = make('ol'), li = STEPS.map((s) => make('li', '', s)); ul.append(...li)
    put(ul, button('Cancel', false, () => { run++; keep(() => put(make('p', 'rn-say', 'Cancelled. The runner deletes the job.'), button('Run again', true, () => keep(ask)))) }))
    let i = 0; const next = () => { if (id !== run) return; if (i) li[i - 1].className = 'done'; if (i === li.length) return end(); li[i].className = 'now'; i++; setTimeout(next, still ? 500 : 1100) }; next()
  }
  const end = () => keep(() => put(make('p', 'rn-say', 'The result is back on your model.'), make('p', 'rn-note', 'In Forge the case is now colored by stress, movement or temperature, and the job can be deleted from the runner with one tap.'), button('Run again', true, () => keep(ask))))
  addr.onkeydown = (e) => { if (e.key === 'Enter') ask() }
  ask()
}
