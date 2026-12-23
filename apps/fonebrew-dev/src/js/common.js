// SPDX-License-Identifier: GPL-3.0-or-later
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const root = new URL('../', import.meta.url);
export function save(name, text, type = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
export const diff = (t) => t.split('\n').map((l) => `<span${l[0] === '+' ? ' class="in"' : l[0] === '-' ? ' class="out"' : ''}>${esc(l) || ' '}</span>`).join('');
/** A run passed along in the part of the address that browsers keep to themselves. */
export async function pack(t) { const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function unpack(t, most = 16e6) {
  const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel(); throw new Error('too large'); } out.push(value); } return new Blob(out).text();
}
/** Takes a file however it comes: picked, dropped on the page, or pasted. */
export function intake(take) {
  const f = $('#file'); $('#pick, #open')?.addEventListener('click', () => f.click()); f?.addEventListener('change', () => { if (f.files[0]) take(f.files[0]); f.value = ''; });
  let deep = 0; const has = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
  addEventListener('dragenter', (e) => { if (has(e)) { deep++; document.body.classList.add('dragging'); } }); addEventListener('dragleave', () => { if (--deep <= 0) { deep = 0; document.body.classList.remove('dragging'); } });
  addEventListener('dragover', (e) => { if (has(e)) e.preventDefault(); }); addEventListener('drop', (e) => { if (!has(e)) return; e.preventDefault(); deep = 0; document.body.classList.remove('dragging'); if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.i>button'); $$('.i>button[aria-expanded=true]').forEach((o) => { if (o !== b) o.setAttribute('aria-expanded', 'false'); });
  if (b) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); if (on) { const s = b.nextElementSibling; s.style.marginLeft = '0px'; const r = s.getBoundingClientRect(); s.style.marginLeft = (r.left < 12 ? 12 - r.left : r.right > innerWidth - 12 ? innerWidth - 12 - r.right : 0) + 'px'; } }
  const d = e.target.closest('dialog'); if (d && (e.target === d || e.target.closest('[data-close]'))) d.close();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.i>button[aria-expanded=true]').forEach((o) => o.setAttribute('aria-expanded', 'false')); });
if (self !== top) $$('a[href^=https]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });

/* a ring shows where the keyboard is, and not where a finger or a mouse went */
addEventListener('keydown', () => document.body.classList.add('keys')); addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
