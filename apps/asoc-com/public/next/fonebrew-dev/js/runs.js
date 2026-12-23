// SPDX-License-Identifier: GPL-3.0-or-later
import { $, $$, esc, intake, root, save, diff, unpack } from './common.js';
import { look } from './read.js';
import { drawStrip } from './strip.js';
import { readRecord, withoutWords } from '../engine/record.js';
let run = null, show = 'all', shown = 0, list = [], job = 0;
const says = $('#says'), tell = (t, fine) => { says.textContent = t; says.classList.toggle('fine', !!fine); };

/** Reads away from the page, so a long session doesn't freeze it. Where a page can't have a worker, it reads here. */
function read(text) { return new Promise((ok, no) => { let w; const here = () => { try { ok(look(text)); } catch (e) { no(e); } }; try { w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch { return here(); } w.onmessage = (e) => { w.terminate(); if (e.data.ok) ok(e.data.ok); else no(new Error(e.data.no)); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage(text); }); }
async function open(text, at) { const j = ++job; tell('Reading it', true); try { const r = await read(text); if (j !== job) return; run = r; tell(''); draw(); if (at != null) go(at); else scrollTo(0, 0); } catch (e) { if (j === job) { $('#drop').hidden = false; $('#found').hidden = true; tell(e.message); } } }
async function take(f) { if (f.size > 200e6) return tell('That file is over 200 MB, which is more than a page can hold.'); open(await f.text()); }
intake(take);
$('#other').addEventListener('click', () => $('#file').click());
const sample = async (at, name = 'export-limit') => open(await (await fetch(new URL(`samples/${name}.run.jsonl`, root))).text(), at);
$$('[data-sample]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); sample(undefined, a.dataset.sample); }));
$('#paste').addEventListener('click', () => $('#paster').showModal()); $('#usetext').addEventListener('click', () => { $('#paster').close(); open($('#text').value); });
document.addEventListener('paste', (e) => { if (e.target.closest?.('input,textarea')) return; const f = e.clipboardData.files[0], t = e.clipboardData.getData('text'); if (f) take(f); else if (t.trim().startsWith('{')) open(t); });

const where = (p) => `<i class="k ${p === 'device' ? '' : p === 'cloud' ? 'cloud' : 'unknown'}"></i>`;
const long = (ms) => (ms < 1000 ? null : ms < 60000 ? `${Math.round(ms / 1000)} seconds` : ms < 5400000 ? `${Math.round(ms / 60000)} minutes` : `${(ms / 3600000).toFixed(1)} hours`);
function theFile(r) {
  const c = r.facts.chain, w = r.wrong.find((x) => !x.says.startsWith('is the last'));
  if (r.tool) return ['The file', 'Read as it is', `${r.tool} files carry no hashes, so a change to one can’t be seen.`];
  if (w) return ['The file', /follow|match/.test(w.says) ? 'Changed since' : 'Not by the rules', `Line ${w.line} ${esc(w.says)}${r.wrong.length > 1 ? `, and ${r.wrong.length - 1} more` : ''}.`];
  return c.whole ? ['The file', 'Whole', 'Every line follows from the one before.'] : ['The file', 'Never closed', 'The run stopped before it could.'];
}
function draw() {
  const f = run.facts, F = $('#found'); $('#drop').hidden = true; F.hidden = false;
  $('#src').textContent = [run.tool ? `${run.tool} session` : `${f.app || 'A'} run`, f.project, f.branch].filter(Boolean).join(' / '); $('#title').textContent = run.title.length > 150 ? run.title.slice(0, 147) + '…' : run.title; const rest = run.asked.split('\n').slice(1).join('\n').trim(); $('#asked').textContent = run.title.length > 150 ? run.asked : rest; $('#asked').hidden = !$('#asked').textContent;
  const rows = [
    ['How it ended', f.ended.split(':')[0], f.ended.includes(':') ? f.ended.slice(f.ended.indexOf(':') + 1).trim() : ''],
    ['Answers', `${f.turns}`, [f.here && `${where('device')}${f.here} on the device`, f.cloud && `${where('cloud')}${f.cloud} in the cloud`, f.unsure && `${where()}${f.unsure} not recorded`].filter(Boolean).join('<br>')],
    ['Models', f.models.length ? esc(f.models.join(', ')) : 'Not recorded', esc(f.servers.join(', '))],
    ['Tokens', f.tokensIn == null || f.tokensUnknown === f.turns ? 'Not reported' : `${f.tokensAbout ? 'About ' : ''}${f.tokensIn.toLocaleString('en')} in`, f.tokensIn == null || f.tokensUnknown === f.turns ? '' : `${f.tokensOut.toLocaleString('en')} out${f.tokensUnknown ? `. ${f.tokensUnknown} answers didn’t say` : ''}`],
    ['Cost', esc(f.cost.split(',')[0]), esc(f.cost.split(',').slice(1).join(',').trim())],
    ['Tools', `${f.tools} used`, [f.failed && `${f.failed} failed`, f.refused && `${f.refused} refused by you`, f.hosts.length && `reached ${esc(f.hosts.slice(0, 4).join(', '))}${f.hosts.length > 4 ? ` and ${f.hosts.length - 4} more` : ''}`].filter(Boolean).join('<br>')],
    long(f.span) && ['Took', long(f.span), f.began ? new Date(f.began).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) : ''],
    theFile(run)
  ].filter(Boolean);
  $('#facts').innerHTML = rows.map(([a, b, d]) => `<div><dt>${a}</dt><dd>${b}${d ? `<small>${d}</small>` : ''}</dd></div>`).join('') + (run.unreadable ? `<div><dt>Couldn’t read</dt><dd>${run.unreadable} lines<small>They are left out here.</small></dd></div>` : '') + (run.problem ? `<div><dt>Version</dt><dd>Newer<small>${run.problem}</small></dd></div>` : '');
  $('#signs').innerHTML = f.signs.length ? f.signs.map((s) => `<button type="button" data-line="${s.line}"><b>${s.label}</b><span>${esc(s.detail)}. Step ${s.step}.</span></button>`).join('') : `<p class="none">${run.left ? 'The words were left out of this file, so some signs can’t be looked for.' : 'None of the six signs of a run going wrong. That says nothing about whether the work is good.'}</p>`;
  $('#strip').hidden = !run.steps.length; if (run.steps.length) { $('#strip canvas').setAttribute('aria-label', `The run in ${run.steps.length} steps, from left to right. The list below says the same in words.`); drawStrip($('#strip'), run.steps, { pick: go }); }
  $('#files').innerHTML = run.files.length ? run.files.map((x) => `<li><code>${esc(x.path)}</code><span>${[x.changed && `${x.acts.includes('created') ? 'made' : x.acts.includes('deleted') ? 'deleted' : 'changed'}${x.changed > 1 ? ` ${x.changed} times` : ''}`, x.read && `read${x.read > 1 ? ` ${x.read} times` : ''}`].filter(Boolean).join(', ')}</span><span class="pm">${x.plus || x.minus ? `<b>+${x.plus}</b> <i>−${x.minus}</i>` : ''}</span></li>`).join('') : '<li><span>None that the file names.</span></li>';
  const of = { all: () => true, said: (d) => d.kind === 'run' || d.title === 'Said', model: (d) => d.kind === 'model', tool: (d) => d.kind === 'tool' || d.kind === 'approval', file: (d) => (d.kind === 'file' && d.act !== 'read') || d.kind === 'commit', cut: (d) => ['shortened', 'summarised', 'left_out'].includes(d.fate), bad: (d) => d.status === 'error' || d.status === 'refused' || d.decision === 'refused' || d.result === 'warning' };
  run.of = of; const names = { all: 'All', said: 'Said', model: 'Answers', tool: 'Tools', file: 'Changes', cut: 'Kept from the model', bad: 'Failed or refused' }; show = 'all'; $('#q').value = '';
  $('#chips').innerHTML = Object.entries(names).map(([k, n]) => [k, n, run.lines.filter(of[k]).length]).filter(([k, , c2]) => c2 || k === 'all').map(([k, n, c2]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'all'}">${n} ${c2}</button>`).join(''); fill();
}
function fill() { const q = $('#q').value.trim().toLowerCase(); list = run.lines.filter((d) => run.of[show](d) && (!q || `${d.title} ${d.detail} ${d.more ?? ''}`.toLowerCase().includes(q))); $('#time').textContent = ''; shown = 0; more(); }
let last = null;
function item(d) {
  const li = document.createElement('li'); li.id = `l${d.i}`; li.className = [d.status === 'error' || d.status === 'refused' || d.decision === 'refused' || d.result === 'warning' ? 'bad' : '', ['shortened', 'summarised', 'left_out'].includes(d.fate) ? 'cut' : ''].join(' ');
  const head = `<b>${d.kind === 'model' ? where(d.place) : ''}${esc(d.title)}</b><span>${esc(d.detail)}</span>`, flags = run.facts.signs.filter((s) => s.line === d.i).map((s) => `<p class="flag">${s.label}. ${esc(s.detail)}.</p>`).join('');
  li.innerHTML = `<span class="n">${d.step && d.step !== last ? d.step : ''}</span>${d.more && d.more.trim() !== d.detail ? `<details><summary>${head}</summary></details>` : `<p class="flat">${head}</p>`}${flags}`; last = d.step;
  li.querySelector('details')?.addEventListener('toggle', (e) => { if (e.target.open && !e.target.querySelector('pre')) { const p = document.createElement('pre'); if (d.diff) p.innerHTML = diff(d.more); else p.textContent = d.more; e.target.append(p); } }); return li;
}
function more(to = shown + 150) { const f = document.createDocumentFragment(); if (!shown) last = null; for (; shown < Math.min(to, list.length); shown++) f.append(item(list[shown])); $('#time').append(f); if (!list.length) $('#time').innerHTML = '<li><span></span><p class="flat"><span>Nothing here.</span></p></li>'; }
new IntersectionObserver((e) => { if (e[0].isIntersecting && run && shown < list.length) more(); }, { rootMargin: '900px' }).observe($('.sh-foot'));
function go(line) { if (show !== 'all' || $('#q').value) { show = 'all'; $('#q').value = ''; $$('#chips button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === 'all')); fill(); } const n = list.findIndex((d) => d.i >= line); if (n < 0) return; if (n >= shown) more(n + 60); const li = $(`#l${list[n].i}`); $$('.hit').forEach((x) => x.classList.remove('hit')); li.classList.add('hit'); li.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const d = li.querySelector('details'); if (d) d.open = true; (d?.firstChild ?? li).focus?.({ preventScroll: true }); }
$('#signs').addEventListener('click', (e) => { const b = e.target.closest('[data-line]'); if (b) go(Number(b.dataset.line)); });
$('#chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; show = b.dataset.k; $$('#chips button').forEach((x) => x.setAttribute('aria-pressed', x === b)); fill(); }); let wait; $('#q').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(fill, 160); });
$('#save').addEventListener('click', () => { $('[data-save=with]').hidden = run.left; $('#saver').showModal(); });
$('#saver').addEventListener('click', (e) => { const b = e.target.closest('[data-save]'); if (!b) return; const name = `${run.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'run'}.run.jsonl`; save(name, b.dataset.save === 'with' ? run.record : withoutWords(readRecord(run.record)), 'application/x-ndjson'); $('#saver').close(); });

async function fromAddress() {
  const h = location.hash.slice(1);
  if (h.startsWith('run=')) { try { await open(await unpack(h.slice(4))); } catch { tell('The run in that link is damaged.'); } }
  else if (h === 'held') { const t = sessionStorage.getItem('run'); sessionStorage.removeItem('run'); if (t) open(t); } else if (h === 'paste') $('#paster').showModal(); else if (h.startsWith('sample')) sample(h.includes(',') ? Number(h.split(',')[1]) : null); else return;
  history.replaceState(null, '', location.pathname);
}
fromAddress(); addEventListener('hashchange', fromAddress);
