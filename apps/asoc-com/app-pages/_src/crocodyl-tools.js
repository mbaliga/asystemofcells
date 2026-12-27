// The logs behind the camera, working on the page: a bout, a round timer, a climb, and the weeks before a competition. Rules ported from the app's Bout.kt, RoundTimer.kt, Climbing.kt and RunUp.kt.
import { $, $$, clamp } from './lib.js';

/* ---------- Bout: the list of calls that were made. Score, clock and result are always worked out from it ---------- */
export const FORMATS = { pool: ['Pool to 5', 5, 180, 1], elimination: ['Elimination to 15', 15, 180, 3], practice: ['Open', null, null, 1] }, WEAPON = { epee: ['Épée', 'Whole body', 'None: both can score at once'], foil: ['Foil', 'Torso', 'Right of way'], sabre: ['Sabre', 'Everything above the hips except the hands', 'Right of way'] };
const ACTIONS = ['Attack', 'On preparation', 'Riposte', 'Counter-attack', 'Remise', 'Point in line'], EPEE = ['Attack', 'Counter-attack', 'Riposte', 'Remise'], other = (s) => s === 'l' ? 'r' : 'l';
export class Bout {
  constructor(w, f, ev = []) { this.w = w; this.f = f; this.ev = ev; this.target = FORMATS[f][1]; this.limitS = FORMATS[f][2]; this.periods = FORMATS[f][3]; }
  run(s, now) { return s.acc + (s.since === null ? 0 : now - s.since); }
  limit(s) { const v = s.decider ? 60 : this.limitS; return v ? v * 1000 : null; }
  timeOut(s, now) { const l = this.limit(s); return l === null || s.phase !== 'fencing' || this.run(s, now) < l ? s : { ...s, phase: 'halted', acc: l, since: null, over: true }; }
  state(now) { return this.timeOut(this.ev.reduce((s, e) => this.apply(this.timeOut(s, e.at), e), { phase: 'ready', l: 0, r: 0, period: 1, acc: 0, since: null, over: false, open: false, decider: false, prio: null, rest: null, cl: [], cr: [], win: null, ignored: false }), now); }
  legal(s, e) { switch (e.type) { case 'allez': return !s.over && ['ready', 'halted', 'rest'].includes(s.phase); case 'halt': return s.phase === 'fencing'; case 'touch': case 'none': return s.open; case 'double': return s.open && this.w === 'epee'; case 'card': return s.phase !== 'done'; case 'end': return s.over && s.phase === 'halted'; case 'lots': return s.phase === 'lots'; case 'finish': return s.phase !== 'done'; } }
  lead(s) { return s.l > s.r ? 'l' : s.r > s.l ? 'r' : null; }
  fin(s, w) { return { ...s, phase: 'done', win: w, open: false, over: false, rest: null }; }
  settle(s) { const top = Math.max(s.l, s.r); if ((s.decider || s.phase === 'lots') && s.l !== s.r) return this.fin(s, this.lead(s)); if (this.target && top >= this.target) return this.fin(s, this.lead(s)); if (this.w === 'sabre' && this.f === 'elimination' && s.period === 1 && top >= 8 && s.phase === 'halted') return { ...s, over: true }; return s; }
  apply(s, e) {
    if (!this.legal(s, e)) return s; const stop = { ...s, acc: this.run(s, e.at), since: null };
    switch (e.type) {
      case 'allez': { const b = s.phase === 'rest' ? { ...s, period: s.period + 1, rest: null } : s; return { ...b, phase: 'fencing', since: e.at, open: true, ignored: false }; }
      case 'halt': return { ...stop, phase: 'halted' }; case 'none': return { ...stop, phase: 'halted', open: false };
      case 'touch': return this.settle({ ...stop, [e.side]: s[e.side] + 1, phase: 'halted', open: false });
      case 'double': { const h = { ...stop, phase: 'halted', open: false }; return s.decider || (this.target && s.l === this.target - 1 && s.r === this.target - 1) ? { ...h, ignored: true } : this.settle({ ...h, l: s.l + 1, r: s.r + 1 }); }
      case 'card': { const k = 'c' + e.side, c = e.card === 'yellow' && s[k].length ? 'red' : e.card, q = { ...stop, phase: s.phase === 'fencing' ? 'halted' : s.phase, [k]: [...s[k], c] }, o = other(e.side); return c === 'yellow' ? q : c === 'red' ? this.settle({ ...q, [o]: q[o] + 1 }) : this.fin(q, o); }
      case 'end': { const c = { ...s, acc: 0, since: null, over: false, open: false }; return s.decider ? this.fin(c, s.prio) : s.period < this.periods ? { ...c, phase: 'rest', rest: e.at } : s.l === s.r ? { ...c, phase: 'lots' } : this.fin(c, this.lead(s)); }
      case 'lots': return { ...s, phase: 'ready', decider: true, prio: e.side }; case 'finish': return this.fin(stop, s.over ? s.decider ? s.prio : this.lead(s) : this.target ? null : this.lead(s));
    }
  }
  add(type, now, more = {}) { const e = { type, at: now, ...more }; return this.legal(this.state(now), e) ? new Bout(this.w, this.f, [...this.ev, e]) : this; }
  back() { let i = this.ev.length - 1; while (i >= 0 && ['allez', 'halt'].includes(this.ev[i].type)) i--; if (i < 0) return this; const e = this.ev[i]; if (['end', 'lots', 'finish'].includes(e.type)) return i === this.ev.length - 1 ? new Bout(this.w, this.f, this.ev.slice(0, -1)) : this; const v = this.ev.slice(); v[i] = { type: 'halt', at: e.at }; return new Bout(this.w, this.f, v); }
  how(a) { const i = this.ev.map((e) => e.type).lastIndexOf('touch'); if (i < 0) return this; const v = this.ev.slice(); v[i] = { ...v[i], how: v[i].how === a ? null : a }; return new Bout(this.w, this.f, v); }
  get undoable() { return this.back() !== this; }
}

/* ---------- RoundTimer: ten seconds to get ready, then work and rest, with a bell at the start, ten seconds before the end and at the end ---------- */
export class Rounds {
  constructor(n, work, rest) { Object.assign(this, { n, work, rest, acc: 0, since: null }); }
  now() { return performance.now(); } get at() { return this.acc + (this.since === null ? 0 : this.now() - this.since); } get on() { return this.since !== null; }
  start() { this.since = this.now(); } pause() { this.acc = this.at; this.since = null; }
  moment(t = this.at) { const L = 1e4, c = (this.work + this.rest) * 1e3, end = L + c * this.n - this.rest * 1e3; if (t < L) return { p: 'Get ready', r: 1, left: L - t, of: L }; if (t >= end) return { p: 'Rounds done', r: this.n, left: 0, of: 1 }; const s = t - L, r = Math.floor(s / c) + 1, i = s % c, w = this.work * 1e3; return i < w ? { p: 'work', r, left: w - i, of: w } : { p: 'Rest', r, left: c - i, of: this.rest * 1e3 }; }
  skip() { const on = this.on; this.acc = this.at + this.moment().left; this.since = on ? this.now() : null; }
  cue(a, b) { const L = 1e4, c = (this.work + this.rest) * 1e3; let q = null; for (let r = 0; r < this.n; r++) [[L + c * r, 'start'], [L + c * r + this.work * 1e3 - 1e4, 'warn'], [L + c * r + this.work * 1e3, 'stop']].forEach(([t, k]) => { if (t > a && t <= b) q = k; }); return q; }
}

/* ---------- RunUp: the weeks on the way to a competition. It counts, and advises nothing ---------- */
const DAY = 864e5, day = (d) => Math.round(d / DAY), monday = (d) => d - ((d + 3) % 7 + 7) % 7;
export function runUp(comp, today, planned, done) { const pd = [...new Set(planned.filter((d) => d < comp))], dd = [...new Set(done.filter((d) => d < comp))], first = Math.min(...pd, ...dd, today), tw = monday(Math.min(today, comp)), last = Math.min(monday(comp), tw + 84), out = []; for (let w = Math.min(tw, Math.max(monday(first), tw - 28)); w <= last; w += 7) { const inW = (d) => d >= w && d < w + 7, open = pd.filter((d) => inW(d) && !dd.includes(d)); out.push({ start: w, done: dd.filter(inW).length, ahead: open.filter((d) => d >= today).length, missed: open.filter((d) => d < today).length }); } return out; }
export const phrase = (n) => n < 0 ? 'over' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 21 ? `in ${n} days` : `in ${Math.floor(n / 7)} weeks`;

/* ---------- on the page ---------- */
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, pick = (name, o, v, attr) => `<p class="pick" role="group" aria-label="${name}">${o.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${k === v}">${l}</button>`).join('')}</p>`;
let ac = null, lock = null; const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }, stay = async (on) => { try { if (on && !lock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch { lock = null; } }, bell = (k) => { try { navigator.vibrate && navigator.vibrate(k === 'stop' ? [90, 60, 90] : 60); } catch {} try { wake(); const hits = k === 'warn' ? [0, .16] : k === 'stop' ? [0, .32, .64] : [0]; hits.forEach((d) => [[1, .30], [2.76, .14], [5.4, .07]].forEach(([m, g]) => { const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + d + .01; o.frequency.value = (k === 'warn' ? 900 : 620) * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * .5, t + .004); a.gain.exponentialRampToValueAtTime(.0004, t + (k === 'warn' ? .22 : 1.3)); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + 1.4); })); } catch {} };

export function tools(root) {
  const pane = $('.pane', root); let sport = 'fence';
  /* fencing */
  let b = new Bout('epee', 'pool'), kept = '', cards = false; const T = () => performance.now(), NM = { l: 'Left', r: 'Right' };
  const stage = (s) => s.phase === 'ready' ? s.decider ? `Priority ${NM[s.prio].toLowerCase()}, one minute` : 'Ready' : s.phase === 'fencing' ? 'Fencing' : s.phase === 'halted' ? s.over ? 'Period over' : 'Halt' : s.phase === 'rest' ? 'Rest' : s.phase === 'lots' ? 'Level at the end of time' : s.win ? `${NM[s.win]} won` : 'Bout over';
  const rest = (s) => Math.max(0, 6e4 - (T() - s.rest)), holds = () => { const a = document.activeElement; if (!a || !a.dataset || !pane.contains(a)) return null; const [k, v] = Object.entries(a.dataset)[0] || []; return k ? `[data-${k}="${v}"]` : null; };
  const fence = (keep) => {
    const s = b.state(T()), lim = b.limit(s), last = b.ev[b.ev.length - 1], tap = s.open, side = (k) => `<button type="button" class="pt ${k}" data-t="${k}" ${tap ? '' : 'disabled'} aria-label="Touch for ${NM[k].toLowerCase()}. Score ${s[k]}"><b>${s[k]}</b><span>${NM[k]}${s['c' + k].map((c) => ` <i class="card ${c}" role="img" aria-label="${c} card"></i>`).join('')}</span></button>`;
    pane.innerHTML = `<div class="bout ${tap ? 'live' : ''}">${side('l')}<div class="mid"><p class="stage" aria-live="polite">${stage(s)}</p><p class="clock">${s.phase === 'rest' ? mmss(rest(s)) : mmss(lim === null ? b.run(s, T()) : Math.max(0, lim - b.run(s, T())))}</p>${b.periods > 1 && !s.decider ? `<p class="stage">Period ${s.period} of ${b.periods}</p>` : ''}</div>${side('r')}</div>
    <div class="deck"><p class="row">${s.phase === 'done' ? '<button type="button" class="go" data-a="new">New bout</button>' : s.phase === 'lots' ? '<button type="button" class="go" data-a="lots">Draw lots</button>' : s.over ? `<button type="button" class="go" data-a="end">${s.decider || s.period >= b.periods ? 'End of time' : 'End period'}</button>` : s.phase === 'fencing' ? '<button type="button" class="go" data-a="halt">Halt</button>' : '<button type="button" class="go" data-a="allez">Allez</button>'}${tap ? `${b.w === 'epee' ? '<button type="button" data-a="double">Both</button>' : ''}<button type="button" data-a="none">No touch</button>` : ''}${b.undoable ? '<button type="button" data-a="undo">Undo</button>' : ''}${s.phase !== 'done' ? `<button type="button" data-a="cards" aria-expanded="${cards}">Cards</button>` : ''}${s.phase !== 'fencing' && b.ev.length && b.legal(s, { type: 'finish' }) ? '<button type="button" data-a="finish">End bout</button>' : ''}</p>
    ${cards && s.phase !== 'done' ? `<div class="cards">${['l', 'r'].map((k) => `<p class="pick" role="group" aria-label="Card for ${NM[k].toLowerCase()}"><span>${NM[k]}</span>${['yellow', 'red', 'black'].map((c) => `<button type="button" data-card="${k}${c}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('')}</p>`).join('')}</div>` : ''}
    ${s.ignored ? '<p class="note">Both hit, but at this score it doesn’t count. Fence on.</p>' : ''}${last && last.type === 'touch' ? `<div class="ask"><h4>How it was scored</h4>${pick('How it was scored', (b.w === 'epee' ? EPEE : ACTIONS).map((a) => [a, a]), last.how, 'data-how')}</div>` : ''}
    <div class="set">${pick('Weapon', Object.keys(WEAPON).map((k) => [k, WEAPON[k][0]]), b.w, 'data-w')}${pick('Bout', Object.keys(FORMATS).map((k) => [k, FORMATS[k][0]]), b.f, 'data-f')}</div><p class="note">Target: ${WEAPON[b.w][1].toLowerCase()}. ${{ epee: 'Both can score at once', foil: 'Right of way decides', sabre: 'Right of way decides' }[b.w]}.</p></div>`; back(keep);
  };
  /* muay thai */
  const SETS = [[3, 180, 60], [3, 120, 60], [5, 180, 120], [5, 180, 60]], FOCUS = ['Shadowboxing', 'Heavy bag', 'Pads', 'Technique', 'Sparring'], TECH = ['Punches', 'Elbows', 'Knees', 'Kicks', 'Teeps', 'Clinch', 'Defense', 'Footwork']; let rd = null, set = 0, foc = 0, tech = {}, heard = 0;
  const muay = (keep) => {
    if (!rd) pane.innerHTML = `<div class="timer"><p class="stage">Rounds × minutes / rest</p>${pick('Rounds, minutes and rest', SETS.map((q, i) => [i, `${q[0]} × ${q[1] / 60} / ${q[2] / 60}`]), set, 'data-set')}<p class="stage">Working on</p>${pick('Working on', FOCUS.map((f, i) => [i, f]), foc, 'data-foc')}<p class="row"><button type="button" class="go" data-a="go">Start rounds</button></p><p class="note">It rings and buzzes at the start, ten seconds before the end, and at the end of every round. Keep this screen open to hear it.</p></div>`;
    else { const m = rd.moment(), done = m.p === 'Rounds done'; pane.innerHTML = `<div class="timer ${m.p === 'work' ? 'work' : ''}"><p class="stage" aria-live="polite">Round ${m.r} of ${rd.n}, ${(m.p === 'work' ? FOCUS[foc] : m.p).toLowerCase()}</p><p class="big">${done ? 'Done' : mmss(m.left)}</p><p class="row">${done ? '' : `<button type="button" class="go" data-a="hold">${rd.on ? 'Pause' : 'Resume'}</button><button type="button" data-a="skip">Skip</button>`}<button type="button" data-a="stop">${done ? 'New rounds' : 'Stop'}</button></p><div class="ask"><h4>Round ${m.r} was</h4><p class="pick" role="group" aria-label="What you worked on in round ${m.r}">${TECH.map((k) => `<button type="button" data-tech="${k}" aria-pressed="${!!(tech[m.r] || {})[k]}">${k}</button>`).join('')}</p></div><p class="note">You tap what you worked on. Nothing is counted from video.</p></div>`; rd.shown = m.r + m.p; } back(keep);
  };
  /* climbing */
  const KIND = { boulder: ['Boulder', ['V', 'Font'], ['Flash', 'After practice']], top: ['Top rope', ['French', 'YDS'], ['Clean']], lead: ['Lead', ['French', 'YDS'], ['Onsight', 'Flash', 'After practice']], auto: ['Auto belay', ['French', 'YDS'], ['Clean']] }, abc = (ns, l) => ns.flatMap((n) => l.flatMap((c) => [`${n}${c}`, `${n}${c}+`])), GR = { V: ['VB', ...Array.from({ length: 18 }, (_, i) => `V${i}`)], Font: ['3', '4', '4+', '5', '5+', ...abc([6, 7, 8], ['A', 'B', 'C']), '9A'], French: ['3', '4a', '4b', '4c', ...abc([5, 6, 7, 8, 9], ['a', 'b', 'c']).slice(0, -1)], YDS: [5, 6, 7, 8, 9].map((n) => `5.${n}`).concat([10, 11, 12, 13, 14, 15].flatMap((n) => ['a', 'b', 'c', 'd'].map((c) => `5.${n}${c}`))) }, START = { V: 'V3', Font: '6A', French: '6a', YDS: '5.10a' };
  let kind = 'boulder', scale = 'V', grade = 'V3', tries = [], log = [], ask = false;
  const climb = (keep) => {
    const styles = KIND[kind][2].filter((s) => !/Flash|Onsight/.test(s) || tries.length <= 1);
    pane.innerHTML = `<div class="climb"><p class="big">${grade}</p><p class="stage"><span aria-live="polite">${tries.length === 1 ? '1 attempt' : `${tries.length} attempts`}</span><span class="since"></span></p>
    ${ask ? `<div class="ask"><h4>How it went</h4><p class="row">${styles.map((s) => `<button type="button" data-send="${s}">${s}</button>`).join('')}<button type="button" data-a="nosend">Back</button></p></div>` : `<p class="row"><button type="button" class="go" data-a="try">Attempt</button><button type="button" data-a="sent" ${tries.length ? '' : 'disabled'}>Sent</button>${kind === 'boulder' ? `<button type="button" data-a="zone" ${tries.length ? '' : 'disabled'}>Zone</button>` : ''}<button type="button" data-a="fell" ${tries.length ? '' : 'disabled'}>Not sent</button></p>`}
    ${log.length ? `<ul class="log">${log.slice(-3).reverse().map((q) => `<li>${q}</li>`).join('')}</ul>` : ''}
    <div class="set">${pick('Climbing', Object.keys(KIND).map((k) => [k, KIND[k][0]]), kind, 'data-kind')}${pick('Grade scale', KIND[kind][1].map((k) => [k, k]), scale, 'data-scale')}</div><div class="strip" role="group" aria-label="Grade" tabindex="-1">${GR[scale].map((g) => `<button type="button" data-g="${g}" aria-pressed="${g === grade}">${g}</button>`).join('')}</div><p class="note">Grades stay in the system you choose and are never converted. Your gym’s own colors work too.</p></div>`;
    const st = $('.strip', pane), on = $('[aria-pressed=true]', st); if (on) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2; back(keep);
  };
  const back = (sel) => { if (!sel) return; const e = $(sel, pane) || $('.go', pane) || $('[data-a]', pane); if (e) e.focus({ preventScroll: true }); }, draw = (keep) => ({ fence, muay, climb })[sport](keep);
  const close = (r) => { log.push(`${grade} ${KIND[kind][0].toLowerCase()}, ${r}, ${tries.length === 1 ? '1 attempt' : `${tries.length} attempts`}`); tries = []; ask = false; };
  pane.addEventListener('click', (e) => {
    const q = e.target.closest('button'); if (!q) return; const d = q.dataset, n = T(); let keep = null;
    if (d.t) { b = b.add('touch', n, { side: d.t }); keep = '[data-a=allez]'; } else if (d.w) { b = new Bout(d.w, b.f); keep = `[data-w=${d.w}]`; } else if (d.f) { b = new Bout(b.w, d.f); keep = `[data-f=${d.f}]`; } else if (d.how) { b = b.how(d.how); keep = `[data-how="${d.how}"]`; } else if (d.card) { b = b.add('card', n, { side: d.card[0], card: d.card.slice(1) }); cards = false; keep = '[data-a=cards]'; }
    else if (d.set) { set = +d.set; keep = `[data-set="${set}"]`; } else if (d.foc) { foc = +d.foc; keep = `[data-foc="${foc}"]`; } else if (d.tech) { const r = rd.moment().r; tech[r] = tech[r] || {}; tech[r][d.tech] = !tech[r][d.tech]; keep = `[data-tech=${d.tech}]`; }
    else if (d.kind) { kind = d.kind; if (!KIND[kind][1].includes(scale)) { scale = KIND[kind][1][0]; grade = START[scale]; } tries = []; ask = false; keep = `[data-kind=${kind}]`; } else if (d.scale) { scale = d.scale; grade = START[scale]; tries = []; ask = false; keep = `[data-scale=${scale}]`; } else if (d.g) { grade = d.g; tries = []; ask = false; keep = `[data-g="${d.g}"]`; } else if (d.send) { close({ Flash: 'flashed', Onsight: 'onsighted', Clean: 'climbed clean' }[d.send] || 'sent after practice'); keep = '[data-a=try]'; }
    else switch (d.a) { case 'allez': wake(); case 'halt': case 'none': case 'double': case 'end': case 'finish': b = b.add(d.a, n); break; case 'lots': b = b.add('lots', n, { side: Math.random() < .5 ? 'l' : 'r' }); break; case 'undo': b = b.back(); keep = '[data-a=undo]'; break; case 'new': b = new Bout(b.w, b.f); break; case 'cards': cards = !cards; keep = '[data-a=cards]'; break;
      case 'go': rd = new Rounds(...SETS[set]); tech = {}; heard = 0; rd.start(); bell('warn'); stay(true); break; case 'hold': rd.on ? rd.pause() : rd.start(); break; case 'skip': rd.skip(); heard = rd.at; if (rd.moment().p === 'Rounds done') { rd.pause(); stay(false); } bell(rd.moment().p === 'work' ? 'start' : 'stop'); keep = '[data-a=skip]'; break; case 'stop': rd = null; stay(false); break;
      case 'try': tries.push(n); break; case 'sent': if (KIND[kind][2].filter((s) => !/Flash|Onsight/.test(s) || tries.length <= 1).length === 1) close(KIND[kind][2].includes('Clean') ? 'climbed clean' : 'sent after practice'); else { ask = true; keep = '[data-send]'; } break; case 'nosend': ask = false; break; case 'zone': close('zone reached'); break; case 'fell': close('not sent'); break; }
    draw(keep || (d.a ? `[data-a=${d.a}]` : null));
  });
  $('.tabs', root).addEventListener('click', (e) => { const q = e.target.closest('button'); if (!q) return; show(q.dataset.k); });
  const show = (k) => { sport = k; $$('.tabs button', root).forEach((q) => q.setAttribute('aria-pressed', q.dataset.k === k)); draw(); }; show('fence');
  setInterval(() => {
    if (document.hidden && !rd) return;
    if (sport === 'fence') { const s = b.state(T()); if (s.phase === 'rest') $('.clock', pane).textContent = mmss(rest(s)); if (s.since === null) { if (s.over && !$('[data-a=end]', pane)) { bell('stop'); fence(holds() && '[data-a=end]'); } return; } const l = b.limit(s), c = $('.clock', pane); c.textContent = mmss(l === null ? b.run(s, T()) : Math.max(0, l - b.run(s, T()))); }
    if (rd && rd.on) { const at = rd.at, c = rd.cue(heard, at), m = rd.moment(at); heard = at; if (c) bell(c); if (sport === 'muay') { if (rd.shown !== m.r + m.p) { muay(holds()); } else { const g = $('.big', pane); g.textContent = mmss(m.left); } } if (m.p === 'Rounds done') { rd.pause(); stay(false); } }
    if (sport === 'climb') { const e = $('.since', pane), l = tries[tries.length - 1]; if (e) e.textContent = l ? `, ${mmss(T() - l)} since the last` : ''; }
  }, 200);
  return { show };
}

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function plan(root) {
  const now = new Date(), today = day(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())), w0 = monday(today), nice = (d, o) => new Date(d * DAY).toLocaleDateString('en-US', { timeZone: 'UTC', ...o }); let weeks = 5, on = [1, 3, 5];
  const out = $('.weeks', root), head = $('.when', root), sl = $('input', root), form = $('.form', root), days = $('.days', root); days.innerHTML = WD.map((d, i) => `<button type="button" data-d="${i}" aria-pressed="${on.includes(i)}">${d}</button>`).join('');
  const draw = () => {
    const comp = w0 + weeks * 7 + 6, plan = []; for (let w = w0 - 21; w < comp; w += 7) on.forEach((d) => { if (w + d < comp) plan.push(w + d); }); const past = plan.filter((d) => d < today), done = past.filter((_, i) => i % 5 !== 3), rows = runUp(comp, today, plan, done);
    head.textContent = `Sunday, ${nice(comp, { month: 'long', day: 'numeric' })}, ${phrase(comp - today)}`; sl.setAttribute('aria-valuetext', `${weeks} weeks away`);
    out.innerHTML = rows.map((q) => { const cur = today >= q.start && today < q.start + 7, t = [q.done && `${q.done} trained`, q.ahead && `${q.ahead} planned`, q.missed && `${q.missed} missed`].filter(Boolean).join(', ') || 'nothing planned'; return `<li class="${cur ? 'cur' : ''} ${comp < q.start + 7 ? 'end' : ''}"><span class="sr">${cur ? 'This week' : `Week of ${nice(q.start, { month: 'long', day: 'numeric' })}`}: ${t}</span><span class="dots" aria-hidden="true">${'<i class="d"></i>'.repeat(q.done)}${'<i class="m"></i>'.repeat(q.missed)}${'<i class="a"></i>'.repeat(q.ahead)}${comp < q.start + 7 ? '<i class="comp"></i>' : ''}</span><b aria-hidden="true">${cur ? 'Now' : nice(q.start, { month: 'short', day: 'numeric' })}</b></li>`; }).join('');
    form.innerHTML = [['Competition', 'Club indoor open'], ['Date', nice(comp, { month: 'long', day: 'numeric', year: 'numeric' })], ['Age on the day', String(Math.floor((comp - day(Date.UTC(1998, 1, 11))) / 365.2425))], ['Category', 'Senior épée'], ['License or member number', '000 000'], ['Emergency contact', 'Saved']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  };
  sl.addEventListener('input', () => { weeks = clamp(+sl.value, 1, 11); draw(); }); days.addEventListener('click', (e) => { const q = e.target.closest('button'); if (!q) return; const d = +q.dataset.d; on = on.includes(d) ? on.filter((x) => x !== d) : [...on, d].sort(); q.setAttribute('aria-pressed', on.includes(d)); draw(); }); draw();
}
