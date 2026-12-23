// A sketch that keeps its promises: Alloy's own constraint solver (packages/solver2d), shared by Draft and Forge, on the bracket from its own test set with three sizes left free.
import { createSolver } from 'solver2d';
import { $ } from './lib.js';
const P = (x, y) => ({ x, y });
const SK = { v: 1, points: { O: { x: 0, y: 0, fixed: true }, A: P(60, 0), B: P(60, 12), C: P(18, 12), E: P(18, 18), D: P(12, 18), F: P(12, 46), G: P(0, 46), H: P(48, 6), I: P(6, 36) },
  entities: { oa: { type: 'line', p1: 'O', p2: 'A' }, ab: { type: 'line', p1: 'A', p2: 'B' }, bc: { type: 'line', p1: 'B', p2: 'C' }, fil: { type: 'arc', c: 'E', p1: 'D', p2: 'C' }, df: { type: 'line', p1: 'D', p2: 'F' }, fg: { type: 'line', p1: 'F', p2: 'G' }, go: { type: 'line', p1: 'G', p2: 'O' }, h1: { type: 'circle', c: 'H', r: 2.5 }, h2: { type: 'circle', c: 'I', r: 2.5 } },
  constraints: [['horizontal', 'oa'], ['vertical', 'ab'], ['horizontal', 'bc'], ['vertical', 'df'], ['horizontal', 'fg'], ['vertical', 'go'], ['tangent', 'bc', 'fil'], ['tangent', 'df', 'fil'], ['radius', 'fil', 6], ['equal', 'h1', 'h2'], ['radius', 'h1', 2.5],
    ['distance', 'A', 'H', 12, 'x'], ['distance', 'G', 'I', 10, 'y']].map(([type, ...r], i) => { const refs = r.filter((q) => typeof q === 'string' && q !== 'x' && q !== 'y'), value = r.find((q) => typeof q === 'number'), axis = r.find((q) => q === 'x' || q === 'y'); return { id: 'k' + i, type, refs, ...(value !== undefined ? { value } : {}), ...(axis ? { axis } : {}) }; }) };
export function draft(host) {
  const s = createSolver(SK); s.solve(); const svg = $('svg', host), g = $('g', svg), out = $('.say', host), NS = 'http://www.w3.org/2000/svg', hs = {}; let W = 0, H = 0, k = 1, ox = 0, oy = 0;
  const mk = (n, c) => { const e = document.createElementNS(NS, n); if (c) e.setAttribute('class', c); g.append(e); return e; }, body = mk('path', 'body'), d1 = mk('path', 'dim'), d2 = mk('path', 'dim'), d3 = mk('path', 'dim'), t1 = mk('text'), t2 = mk('text'), t3 = mk('text'); t2.setAttribute('class', 'v');
  const X = (x) => ox + x * k, Y = (y) => oy - y * k, f = (v) => v.toFixed(1);
  const pull = { B: ['the foot', 'Longer or thicker'], F: ['the arm', 'Taller or thicker'], H: ['the hole in the foot', ''], I: ['the hole in the arm', ''] };
  for (const id in pull) { const b = document.createElement('button'); b.type = 'button'; b.className = 'grab'; b.setAttribute('aria-label', `Pull ${pull[id][0]}. Arrow keys work too.`); host.querySelector('.sheet').append(b); hs[id] = b;
    let on = null; b.addEventListener('pointerdown', (e) => { on = { x: e.clientX, y: e.clientY, p: s.positions().points[id] }; s.dragStart(id); b.setPointerCapture && b.setPointerCapture(e.pointerId); b.classList.add('on'); host.classList.add('used'); });
    b.addEventListener('pointermove', (e) => { if (!on) return; go(id, on.p[0] + (e.clientX - on.x) / k, on.p[1] - (e.clientY - on.y) / k); }); const up = () => { if (on) { on = null; s.dragEnd(); b.classList.remove('on'); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); const p = s.positions().points[id]; s.dragStart(id); go(id, p[0] + d[0], p[1] + d[1]); s.dragEnd(); }); }
  // the sheet has room for so much, and a hole stays inside its arm; every rule between the lines is the solver's
  function go(id, x, y) { const p = s.positions().points, L = { B: [Math.max(38, p.F[0] + 28), 78, 7, Math.min(22, p.F[1] - 20)], F: [7, Math.min(26, p.B[0] - 28), Math.max(28, p.B[1] + 20), 52], H: [p.F[0] + 14, 66, 3.5, p.B[1] - 3.5], I: [3.5, p.F[0] - 3.5, p.B[1] + 8, 42] }[id]; s.drag([Math.min(L[1], Math.max(L[0], x)), Math.min(L[3], Math.max(L[2], y))]); draw(); }
  function draw() {
    const { points: p, radii: r } = s.positions(), c = (id) => { const R = r[id === 'H' ? 'h1' : 'h2'] * k, x = X(p[id][0]), y = Y(p[id][1]); return `M${f(x - R)} ${f(y)}a${f(R)} ${f(R)} 0 1 0 ${f(2 * R)} 0a${f(R)} ${f(R)} 0 1 0 ${f(-2 * R)} 0Z`; }, q = (id) => `${f(X(p[id][0]))} ${f(Y(p[id][1]))}`, R = Math.hypot(p.C[0] - p.E[0], p.C[1] - p.E[1]) * k;
    body.setAttribute('d', `M${q('O')}L${q('A')}L${q('B')}L${q('C')}A${f(R)} ${f(R)} 0 0 1 ${q('D')}L${q('F')}L${q('G')}Z${c('H')}${c('I')}`);
    const y = Y(0) + 26, x = X(0) - 24; d1.setAttribute('d', `M${f(X(0))} ${y - 6}v12M${f(X(0))} ${y}H${f(X(p.A[0]))}m0 -6v12`); d2.setAttribute('d', `M${x - 6} ${f(Y(0))}h12M${x} ${f(Y(0))}V${f(Y(p.G[1]))}m-6 0h12`); d3.setAttribute('d', `M${f(X(p.B[0]) + 20)} ${f(Y(0))}h12m-6 0V${f(Y(p.B[1]))}m-6 0h12`);
    t1.textContent = p.A[0].toFixed(1); t1.setAttribute('x', f((X(0) + X(p.A[0])) / 2)); t1.setAttribute('y', y + 24); t2.textContent = p.G[1].toFixed(1); t2.setAttribute('transform', `translate(${x - 14} ${f((Y(0) + Y(p.G[1])) / 2)}) rotate(-90)`); t3.textContent = p.B[1].toFixed(1); t3.setAttribute('x', f(X(p.B[0]) + 60)); t3.setAttribute('y', f((Y(0) + Y(p.B[1])) / 2 + 6));
    for (const id in hs) hs[id].style.transform = `translate(${f(X(p[id][0]) - 24)}px,${f(Y(p[id][1]) - 24)}px)`;
    const a = s.analyse(); out.textContent = `${SK.constraints.length} rules kept, ${a.dof} sizes free`;
  }
  const size = () => { const b = svg.getBoundingClientRect(); W = b.width; H = b.height; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); k = Math.min((W - 124) / 78, (H - 84) / 53); ox = 48 + Math.max(0, (W - 124 - 78 * k) * .3); oy = H - 58; draw(); }; new ResizeObserver(size).observe(svg); size();
  return { s, draw, go };
}
