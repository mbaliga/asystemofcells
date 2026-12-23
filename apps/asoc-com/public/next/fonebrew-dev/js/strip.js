// SPDX-License-Identifier: GPL-3.0-or-later
// A run from left to right. The tea is how much the model was given at each step: plain where it ran on the device,
// hatched where it ran in the cloud. Under it, what it did. Over it, where something looks wrong.
import { kindOf } from '../engine/drift.js';
const NUM = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n ?? 0));
export function stripData(r, signs) {
  const steps = []; let cur = null; const at = (i) => { cur = { line: i, place: null, given: null, out: 0, acts: [], cut: null, said: false, signs: [] }; steps.push(cur); return cur; };
  let said = false, cut = null;
  r.entries.forEach((e, i) => {
    if (e.type === 'model') { const s = at(i); s.place = e.place; s.given = e['gen_ai.usage.input_tokens'] ?? null; s.out = e['gen_ai.usage.output_tokens'] ?? 0; s.model = e['gen_ai.request.model']; s.role = e.role; s.said = said; s.cut = cut; said = false; cut = null; }
    else if (e.type === 'context') { if (e.part === 'message' && e.name !== 'to a helper') said = true; if (e.fate === 'summarised') cut = 'summarised'; }
    else if (cur) {
      if (e.type === 'tool') { const k = kindOf(e['gen_ai.tool.name'] ?? '', e.arguments?.text ?? ''); if (k !== 'edit' || r.entries[i + 1]?.type !== 'file') cur.acts.push({ k: k === 'edit' ? 'other' : k, bad: e.status === 'error' || e.status === 'refused' || (e.exit_code ?? 0) !== 0, line: i }); }
      else if (e.type === 'file' && e.act !== 'read') cur.acts.push({ k: 'edit', line: i }); else if (e.type === 'commit') cur.acts.push({ k: 'commit', line: i }); else if (e.type === 'approval' && e.decision === 'refused') cur.acts.push({ k: 'no', line: i });
    }
  });
  for (const s of signs) { const st = steps.findLast((x) => x.line <= (s.line ?? r.entries.findIndex((e) => e.step === s.step))) ?? steps[0]; st?.signs.push(s); }
  return steps;
}
export function drawStrip(fig, steps, { pick, label = true } = {}) {
  const cv = fig.querySelector('canvas'), cap = fig.querySelector('figcaption'), x = cv.getContext('2d'), css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); let over = null, W = 0, H = 0, PX = 0;
  const known = steps.some((s) => s.given), most = Math.max(1, ...steps.map((s) => s.given ?? 0)), n = steps.length;
  const idle = known ? 'How much the model was given at each step. Plain is on the device, hatched is in the cloud. Below: ○ read, ■ changed a file, ✓ tests passed, × something failed, • you spoke. ▼ marks a bad sign.' : 'This file doesn’t say how much the model was given. Below: ○ read, ■ changed a file, ✓ tests passed, × something failed, • you spoke. ▼ marks a bad sign.';
  const hatch = () => { const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = c.height = 9 * d; const y = c.getContext('2d'); if (!y) return css('--tea'); y.scale(d, d); y.fillStyle = css('--tea'); y.fillRect(0, 0, 9, 9); y.strokeStyle = css('--deep'); y.lineWidth = 2.3; y.beginPath(); for (const o of [-9, 0, 9]) { y.moveTo(o - 1, 10); y.lineTo(o + 10, -1); } y.stroke(); const p = x.createPattern(c, 'repeat'); p?.setTransform?.(new DOMMatrix().scale(1 / d)); return p; };
  const X = (i) => PX + (W - PX * 2) * (n === 1 ? .5 : (i + .5) / n);
  function draw() {
    const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); PX = Math.max(14, Math.min(84, W * .05));
    const k = css('--k'), m = css('--m'), bad = css('--bad'), good = css('--good'), g = css('--g'), base = H - 74, top = 46, step = (W - PX * 2) / n, Y = (v) => base - (base - top) * Math.sqrt((v ?? 0) / most), fill = hatch();
    const main = steps.map((s, i) => [s, i]).filter(([s]) => s.role !== 'A helper');
    // The surface: a level per step that eases into the next, and drops sharply where the conversation was cut down.
    const wave = () => { x.beginPath(); x.moveTo(0, base); const f = main[0]; if (!f) return; let py = Y(f[0].given); x.lineTo(0, py); for (const [s, i] of main) { const y = Y(s.given), a = X(i) - step / 2, e = Math.min(step * .7, 34); if (s.cut) { x.lineTo(a, py); x.lineTo(a, y); } else x.bezierCurveTo(a, py, a, y, a + e, y); x.lineTo(X(i) + step * .3, y); py = y; } x.lineTo(W, py); x.lineTo(W, base); x.closePath(); };
    if (known) { wave(); x.fillStyle = css('--tea'); x.fill(); x.save(); wave(); x.clip(); x.beginPath(); for (const [s, i] of main) if (s.place === 'cloud') x.rect(X(i) - step / 2 - (i === main[0][1] ? PX : 0), 0, step + (i === main.at(-1)[1] || i === main[0][1] ? PX : .5), base); x.fillStyle = fill; x.fill(); x.restore(); }
    for (const [i, s] of steps.entries()) if (s.role === 'A helper' && known) { const s2 = Math.max(10, Math.min(26, step * .7)), y = base - s2 / 2 - 10; x.beginPath(); x.roundRect(X(i) - s2 / 2, y - s2 / 2, s2, s2, [s2 * .46, s2 * .54, s2 * .42, s2 * .5]); x.fillStyle = s.place === 'device' ? css('--here') : css('--cloud'); x.fill(); }
    if (over !== null) { x.fillStyle = k; x.globalAlpha = .13; x.fillRect(X(over) - step / 2, 0, step, H); x.globalAlpha = 1; }
    const z = Math.max(3.2, Math.min(7, step * .34));
    steps.forEach((s, i) => {
      if (s.said && step > 3) { x.fillStyle = k; x.beginPath(); x.arc(X(i) - step / 2, base, 4.5, 0, 7); x.fill(); }
      s.acts.slice(0, step < 5 ? 1 : 3).forEach((a, j) => { const cx = X(i), cy = base + 17 + j * 17; x.lineWidth = 1.9; x.strokeStyle = x.fillStyle = a.bad || a.k === 'no' ? bad : a.k === 'test' ? good : k; x.beginPath(); if (a.bad || a.k === 'no') { x.moveTo(cx - z * .7, cy - z * .7); x.lineTo(cx + z * .7, cy + z * .7); x.moveTo(cx + z * .7, cy - z * .7); x.lineTo(cx - z * .7, cy + z * .7); x.stroke(); } else if (a.k === 'edit') { x.roundRect(cx - z * .8, cy - z * .8, z * 1.6, z * 1.6, z * .3); x.fill(); } else if (a.k === 'test') { x.moveTo(cx - z * .8, cy); x.lineTo(cx - z * .15, cy + z * .7); x.lineTo(cx + z * .9, cy - z * .7); x.stroke(); } else if (a.k === 'commit') { x.arc(cx, cy, z, 0, 7); x.fill(); } else if (a.k === 'read') { x.arc(cx, cy, z * .72, 0, 7); x.stroke(); } else { x.moveTo(cx - z * .7, cy); x.lineTo(cx + z * .7, cy); x.stroke(); } });
      s.signs.slice(0, 1).forEach(() => { const cx = X(i), y = (known ? Y(s.given) : base) - 12; x.fillStyle = bad; x.strokeStyle = g; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 10, y - 16); x.lineTo(cx + 10, y - 16); x.lineTo(cx, y); x.closePath(); x.stroke(); x.fill(); });
    });
    if (label && known) { x.font = '600 13px Jakarta,sans-serif'; const cuts = steps.map((s, i) => [s, i]).filter(([s]) => s.cut), peak = steps.findIndex((s) => s.given === most); const put = (t, cx, y) => { const w = x.measureText(t).width; const px = Math.max(8, Math.min(W - w - 8, cx)); x.fillStyle = k; x.fillText(t, px, y); }; put(`${NUM(most)} tokens`, X(peak) - x.measureText(`${NUM(most)} tokens`).width / 2, top - 32); cuts.slice(0, 3).forEach(([s, i]) => { if (Math.abs(X(i) - X(peak)) > 130 || i > peak) put('cut down here', X(i) - step / 2 + 8, Math.max(top + 14, Y(s.given) - (step < 40 ? 62 : 34))); }); }
  }
  const tell = (i) => { const s = steps[i]; const does = s.acts.map((a) => ({ read: 'looked something up', edit: 'changed a file', test: a.bad ? 'tests failed' : 'tests passed', command: a.bad ? 'a command failed' : 'ran a command', commit: 'committed', no: 'was refused', other: a.bad ? 'a tool failed' : 'used a tool' }[a.k])); cap.textContent = `Step ${i + 1}${s.role ? `, ${s.role.toLowerCase()}` : ''}: ${s.given != null ? `${s.given.toLocaleString('en')} tokens given` : 'tokens not reported'} ${s.place === 'device' ? 'on the device' : s.place === 'cloud' ? 'in the cloud' : ''}. ${[...new Set(does)].join(', ')}${does.length ? '.' : ''}${s.signs.length ? ` ${s.signs.map((q) => q.detail).join('. ')}.` : ''}`; };
  const find = (e) => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - PX) / ((W - PX * 2) / n)))); };
  cap.textContent = idle; cv.onpointermove = (e) => { const i = find(e); if (i !== over) { over = i; tell(i); draw(); } }; cv.onpointerleave = () => { over = null; cap.textContent = idle; draw(); }; cv.onclick = (e) => { const i = find(e); over = i; tell(i); draw(); pick?.(steps[i].line); };
  fig._ro?.disconnect(); fig._ro = new ResizeObserver(draw); fig._ro.observe(cv); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', draw); document.fonts?.ready.then(draw); draw();
}
