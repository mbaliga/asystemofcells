// brwsr, running. Ported from ui/Orb.kt, ui/Wall.kt, ui/SiteMenu.kt, ui/Sheets.kt, ui/ZapprBar.kt, ui/BrwsrScreen.kt, web/Browser.kt, data/TopSites.kt.
// page.js, zappr.js, the Nakd snippet and builtin.txt are the app's own files, unchanged (brwzr-gen.js).
import { RM } from './gl3.js';
import { Builder, Hosts, UrlInput, ENGINES, hideCss, nearest } from './brwzr-core.js';
import { arrange, offset, project } from './brwzr-wall.js';
import { pageJs, zapprJs, nakdOnce, BUILTIN } from './brwzr-gen.js';
import { SITES, bySite, LIST, advert, chair, HUES } from './brwzr-sites.js';

const $ = (q, r = document) => r.querySelector(q);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (tag === 'button') e.type = 'button'; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IC = { fwd: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z', back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z', menu: 'M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z', close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z', reload: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z', home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z', search: 'M15.5 14h-.79l-.28-.27A6.5 6.5 0 1 0 13.73 14.43l.27.28v.79l5 4.99L20.49 19zM9.500 14a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z', check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z', up: 'M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z', down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z' };
const icon = (k, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const ibtn = (cls, k, label, fn, s) => { const b = el('button', cls); b.innerHTML = icon(k, s); b.setAttribute('aria-label', label); b.onclick = fn; return b; };

/* ---- motion: Compose's tween (FastOutSlowInEasing) and spring ---- */
const ease = (x) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const t = (a + b) / 2, u = 1 - t; (3 * u * u * t * .4 + 3 * u * t * t * .2 + t * t * t < x) ? a = t : b = t; } const t = (a + b) / 2; return 3 * (1 - t) * t * t + t * t * t; };
const run = (step) => { let id = 0, last = 0, dead = false; const f = (t) => { if (dead) return; const d = last ? Math.min(.04, (t - last) / 1000) : .016; last = t; if (step(d) !== false) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { dead = true; cancelAnimationFrame(id); }; };
const tween = (ms, fn, done) => { if (RM.matches) { fn(1); done && done(); return () => {}; } let t = 0; return run((d) => { t = Math.min(1, t + d * 1000 / ms); fn(ease(t)); if (t >= 1) { done && done(); return false; } }); };

/* ---- state: data/Settings.kt, data/SiteRules.kt, data/TopSites.kt ---- */
const STYLES = { Curved: 'Curved wall', Flat: 'Flat grid', Coverflow: 'Coverflow', Carousel: 'Carousel' };
const FONTS = { Site: null, Sans: 'system-ui, -apple-system, Roboto, sans-serif', Serif: "Georgia, 'Noto Serif', serif", Mono: "ui-monospace, 'Roboto Mono', monospace" };
const set = { corner: { r: true, b: true }, wall: 'Curved', engine: 'DuckDuckGo', adblock: true, cosmetic: true, globalCss: '' };
const NEW = { zaps: [], textZaps: [], css: '', nakd: false, adblockOff: false, jsOff: false, dark: false, unstick: false, hideImages: false, font: 'Site', textZoom: 100 };
const engine = new Builder().addList(BUILTIN).addList(LIST).build();
let rules = {}, sites = {}, thumbs = {}, session = 0, tabs = [], cur = null, nextId = 1;
const ruleOf = (h) => (h && rules[h]) || NEW;
const seed = () => { sites = {}; thumbs = {}; SITES.forEach((s) => { sites[s.host] = { host: s.host, url: s.url, title: s.title, visits: s.visits, last: Date.now() - s.days * 864e5, pinned: !!s.pinned, hidden: false }; }); };
seed();
const score = (s, now) => (s.visits + 1) * Math.exp(-Math.max(0, now - s.last) / 864e5 * .0495);
const ranked = (n = 24) => { const now = Date.now(); return Object.values(sites).filter((s) => !s.hidden).sort((a, b) => (b.pinned - a.pinned) || score(b, now) - score(a, now)).slice(0, n); };

/* ---- a page: its own tree, the app's own page script running in it ---- */
const BASE = 'html{display:block;height:100%;overflow:hidden auto;background:#fff}';
const buildDoc = (root, css, body, base = BASE) => {
  const st = el('style'); st.setAttribute('data-brwsr', '0'); st.textContent = base;
  const html = document.createElement('html'), head = document.createElement('head'), bd = document.createElement('body'), pg = el('style'); pg.textContent = css; head.append(pg); bd.innerHTML = body; html.append(head, bd); root.replaceChildren(st, html);
  return { html, head, body: bd };
};
const keysOf = (n) => { const k = new Set(); n.querySelectorAll('[id],[class]').forEach((e) => { if (e.id) k.add('#' + e.id); e.classList.forEach((c) => k.add('.' + c)); }); return [...k]; };
const cosmeticFor = (host, keys) => { const ex = engine.genericSelectorsExcept(host); return engine.genericFor(keys).filter((s) => !ex.has(s)); };
const firstThumb = (host) => { const s = bySite[host]; if (!s) return null; const h = el('div').attachShadow({ mode: 'open' }), d = buildDoc(h, s.css, s.html), c = el('style'); d.body.querySelectorAll('[data-late]').forEach((e) => { e.hidden = true; }); c.setAttribute('data-brwsr', '1'); c.textContent = hideCss([...engine.genericLowly, ...cosmeticFor(host, keysOf(d.body))]); d.head.append(c); return d.html; };
const thumbOf = (host) => thumbs[host] || (thumbs[host] = firstThumb(host));
const pageJson = (r) => { const o = { zaps: r.zaps, textZaps: r.textZaps }; ['css', 'nakd', 'dark', 'unstick', 'hideImages', 'adblockOff'].forEach((k) => { if (r[k]) o[k] = r[k]; }); if (FONTS[r.font]) o.font = FONTS[r.font]; return o; };
const cfg = () => ({ sites: Object.fromEntries(Object.entries(rules).map(([h, r]) => [h, pageJson(r)])), cosmetic: set.adblock && set.cosmetic, lowly: hideCss(engine.genericLowly), globalCss: set.globalCss, gpc: true });
class FakeNavigator {}
const isHome = (u) => { try { const x = new URL(u); return !x.search && (x.pathname === '/' || !x.pathname); } catch (e) { return false; } };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

class Tab {
  constructor(url) { Object.assign(this, { id: nextId++, url: url || null, title: url ? (bySite[Hosts.hostOf(url)] || {}).title || '' : '', progress: 100, landing: true, nakdNow: false, blocked: 0, host: Hosts.hostOf(url || ''), hist: url ? [url] : [], at: url ? 0 : -1, timers: [], doc: null, win: null }); this.view = el('div', 'view'); this.root = this.view.attachShadow({ mode: 'open' }); this.view.hidden = true; $('#web').append(this.view); this.root.addEventListener('click', (e) => this.click(e)); }
  get site() { return bySite[this.host]; }
  get active() { return set.adblock && !ruleOf(this.host).adblockOff; }
  later(ms, fn) { this.timers.push(setTimeout(fn, RM.matches ? Math.min(ms, 60) : ms)); }
  click(e) {
    const a = e.target.closest('a'), b = e.target.closest('button'); if (a) e.preventDefault(); if (!b || ruleOf(this.host).jsOff) return;
    const box = b.closest('.cookie-banner,.newsletter-popup'); if (box) box.remove(); else if (b.classList.contains('hue')) { this.hue = ((this.hue || 0) + 1) % HUES.length; const s = $('.hero svg', this.root); if (s) s.outerHTML = chair(HUES[this.hue]); }
  }
  go(url) { this.hist = this.hist.slice(0, this.at + 1).concat(url); this.at = this.hist.length - 1; this.load(url); }
  load(url) {
    this.timers.forEach(clearTimeout); this.timers = []; const host = Hosts.hostOf(url), rule = ruleOf(host), site = bySite[host];
    Object.assign(this, { raw: false, landing: false, url, host, blocked: 0, nakdNow: false, progress: 10, doc: null, win: null }); this.root.replaceChildren(); this.view.style.setProperty('--t', rule.textZoom / 100 + 'px'); this.view.style.fontSize = 16 * rule.textZoom / 100 + 'px';
    if (!site) { this.title = 'Webpage not available'; this.later(420, () => { buildDoc(this.root, 'body{margin:20px;font:400 16px/1.45 Roboto,Inter,sans-serif;color:#1b1b1b;overflow-wrap:anywhere}h2{font-size:24px}', `<h2>Webpage not available</h2><p>The webpage at <b>${esc(url)}</b> could not be loaded because:</p><p>net::ERR_INTERNET_DISCONNECTED</p>`); this.progress = 100; sync(); }); sync(); return; }
    this.title = site.title;
    const js = !rule.jsOff, count = (l) => l.reduce((n, r) => n + (!js && /\.js$|beat$/.test(r[0]) ? 0 : 1 + (this.active && engine.shouldBlock(r[0], host) ? 0 : count(r[2] || []))), 0), total = count(site.reqs); let done = 0;
    const tick = () => { done++; this.progress = Math.max(this.progress, Math.min(100, Math.round(10 + 90 * done / total))); if (done >= total) this.finished(); sync(true); };
    /* shouldInterceptRequest: every request the page makes is put to the filter; a refused one gets an empty answer at once */
    const ask = (l) => l.forEach(([u, ms, next, fill]) => {
      if (!js && /\.js$|beat$/.test(u)) return;
      if (this.active && engine.shouldBlock(u, host)) { this.blocked++; session++; this.later(10, tick); return; }
      this.later(ms * 2, () => { if (fill) { const s = $(`[data-slot="${fill[0]}"]`, this.root); if (s) s.innerHTML = advert(fill[1]); } if (next) ask(next); tick(); });
    });
    this.later(140, () => {
      const d = this.doc = buildDoc(this.root, site.css, site.html); if (!js) this.root.querySelectorAll('[data-js]').forEach((e) => e.remove()); else { this.root.querySelectorAll('[data-late]').forEach((e) => { e.hidden = true; this.later(2600, () => { e.hidden = false; }); }); }
      if (js) this.inject(d); this.view.classList.add('wait'); setTimeout(() => this.view.classList.remove('wait'), 80); ask(site.reqs); sync(true);
    });
    sync();
  }
  /** the same page, already loaded: every advert in its place if nothing was refused, none if the filter was on */
  instant(url, dirty) {
    this.timers.forEach(clearTimeout); this.timers = []; const host = Hosts.hostOf(url), site = bySite[host]; Object.assign(this, { raw: true, landing: false, url, host, title: site.title, progress: 100, nakdNow: false, blocked: dirty ? 0 : verdicts(host).filter((v) => v.no).length });
    const d = this.doc = buildDoc(this.root, site.css, site.html); this.view.style.setProperty('--t', '1px'); this.view.style.fontSize = '16px'; if (dirty) verdicts(host).forEach((v) => { if (v.fill) { const s = $(`[data-slot="${v.fill[0]}"]`, this.root); if (s) s.innerHTML = advert(v.fill[1]); } }); this.inject(d); this.view.classList.remove('wait'); if (!dirty) { this.view.classList.add('wait'); setTimeout(() => this.view.classList.remove('wait'), 80); } sync();
  }
  inject(d) {
    const root = this.root;
    this.fdoc = { documentElement: d.html, head: d.head, body: d.body, readyState: 'complete', createElement: (t) => document.createElement(t), createTreeWalker: (...a) => document.createTreeWalker(...a), querySelector: (q) => root.querySelector(q), querySelectorAll: (q) => root.querySelectorAll(q), elementFromPoint: (x, y) => root.elementFromPoint(x, y), addEventListener() {}, set adoptedStyleSheets(v) { } };
    const w = this.win = { CSS: window.CSS, BrwsrBridge: { survey: (_, keys) => { if (this.win !== w || !this.active || !set.cosmetic) return; const s = cosmeticFor(this.host, JSON.parse(keys)); if (s.length) w.__brwsr.addCss(hideCss(s)); }, zappr: (_, json) => zapMsg(JSON.parse(json)) } }; w.top = w;
    pageJs(w, this.fdoc, { hostname: this.host }, FakeNavigator, cfg());
    const own = engine.siteSelectorsFor(this.host); if (own.length && this.active && set.cosmetic) w.__brwsr.addCss(hideCss(own));
  }
  finished() { const s = sites[this.host] || (sites[this.host] = { host: this.host, url: `https://${this.host}/`, visits: 0, pinned: false }); s.title = this.title; s.visits++; s.last = Date.now(); s.hidden = false; this.later(1500, () => { if (cur === this) this.capture(); }); window.tell && window.tell({ host: this.host, blocked: this.blocked, blocking: this.active }); }
  capture() { if (this.raw || this.landing || !this.url || !this.doc) return; const c = this.doc.html.cloneNode(true); c.querySelectorAll('[data-brwsr-ui]').forEach((e) => e.remove()); this.thumb = c; if (this.doc.html.scrollTop < 40 && isHome(this.url)) thumbs[this.host] = c; }
}
/** every request a page would make, put to the app's own filter. `no`: refused. `never`: asked for by something refused, so never sent. */
const verdicts = (host) => { const out = [], walk = (l, dead) => l.forEach(([u, , next, fill]) => { const no = !dead && engine.shouldBlock(u, host); out.push({ u, host: Hosts.hostOf(u), no, never: dead, fill }); walk(next || [], dead || no); }); walk(bySite[host].reqs, false); return out; };
const refresh = () => tabs.forEach((t) => { if (t.win) t.win.__brwsr.apply(cfg()); });
const updateRule = (f) => { const h = cur.host; if (!h) return; rules = { ...rules, [h]: { ...ruleOf(h), ...f(ruleOf(h)) } }; refresh(); };
const onPage = () => !!cur && !cur.landing && !!cur.url;
const newTab = (url, sel = true) => { const t = new Tab(url); tabs.push(t); if (sel) select(t); return t; };
const select = (t) => { if (zap.on) stopZap(); if (cur && cur !== t) cur.capture(); cur = t; };
const showPage = () => { if (!cur.url) return; if (cur.doc || cur.root.childNodes.length) cur.landing = false; else cur.load(cur.url); };
const closeTab = (t) => { const i = tabs.indexOf(t); if (i < 0) return; tabs.splice(i, 1); t.timers.forEach(clearTimeout); t.view.remove(); if (cur === t) { cur = null; if (tabs.length) select(tabs[Math.max(0, i - 1)]); else newTab(); } };
const goHome = () => { if (zap.on) stopZap(); cur.capture(); cur.landing = true; sync(); };
const submit = (text) => { const u = UrlInput.resolve(text, set.engine); if (u) cur.go(u); };
const back = () => { if (zap.on) { stopZap(); return true; } if (cur.landing) { if (cur.url) { showPage(); sync(); return true; } return false; } if (cur.at > 0) { cur.load(cur.hist[--cur.at]); return true; } goHome(); return true; };
const setNakd = (on, always) => { cur.nakdNow = on; if (always || !on) updateRule(() => ({ nakd: on && always })); if (on) { if (!always && cur.win) nakdOnce(cur.fdoc); } else cur.load(cur.url); };

/* ---- the wall: ui/Wall.kt. brwzr-wall.js works out where every card stands; this draws them there.
   The app gives each card a lens of its own and two columns to a phone, so its curve breaks up and its ring overlaps. Here one lens takes in the whole wall. ---- */
const hash = (s) => { let h = 0; for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0; return h & 0x7fffffff; };
const hsv = (h, s, v) => { const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return `rgb(${f(5)},${f(3)},${f(1)})`; };
const face = (it, w) => {
  const f = el('div', 'face'); f.setAttribute('aria-hidden', 'true'); f.inert = true;
  if (it.thumb) { const s = el('div', 'shot'), r = s.attachShadow({ mode: 'open' }), st = el('style'); st.textContent = 'html{display:block;height:100%;overflow:hidden;background:#fff}'; r.append(st, it.thumb.cloneNode(true)); s.style.transform = `scale(${w / 390})`; f.append(s); return f; }
  const hue = hash(it.key) % 360; f.style.background = `linear-gradient(${hsv(hue, .38, .34)},${hsv(hue, .5, .13)})`; f.innerHTML = '<i style="width:62%"></i><i style="width:90%"></i><i style="width:78%"></i><i style="width:45%"></i>'; f.append(el('b', '', it.title.slice(0, 1).toUpperCase())); return f;
};
const css3d = (p) => `translate3d(${p.x}px,0,${p.z}px) rotateY(${p.yaw}deg) scale(${p.s})`, mix = (a, b, t) => a + (b - a) * t;
class WallView {
  constructor(box, opt) { this.box = box; this.opt = opt; this.pos = 0; this.stop = null; box.addEventListener('pointerdown', (e) => this.down(e)); box.addEventListener('click', (e) => { if (this.ate) { e.stopPropagation(); e.preventDefault(); this.ate = false; } }, true); box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && this.flow) { e.preventDefault(); this.to(Math.round(this.pos) + d); } }); }
  draw(items, style) {
    if (this.stop) this.stop(); this.stop = null; const keep = this.sc && this.style === style ? this.sc.scrollTop : 0; this.items = items; this.style = style; this.flow = style === 'Coverflow' || style === 'Carousel'; this.ring = style === 'Carousel';
    this.box.querySelectorAll('.scroll,.flow,.cap').forEach((e) => e.remove()); this.sc = this.mo = null; this.W = innerWidth; this.H = innerHeight; if (!items.length) return;
    this.g = arrange(style, this.W, this.H, items.length); this.cw = this.g.w; if (this.flow) this.drawFlow(); else { this.drawGrid(); this.sc.scrollTop = keep; }
  }
  card(it, w, reflect, label) {
    const c = el('div', 'card' + (it.on ? ' on' : '')), b = el('button', 'pic'); b.style.height = w / .8 + 'px'; b.setAttribute('aria-label', it.title); b.append(face(it, w)); c.append(b); b._it = it; c.style.width = w + 'px'; c.style.transformOrigin = `50% ${w / 1.6}px`;
    if (reflect) { const r = el('div', 'refl'); r.style.height = w / 2 + 'px'; const f = face(it, w); f.style.height = w / .8 + 'px'; f.style.transform = `translateY(${w / .8}px) scaleY(-1)`; r.append(f); c.append(r); } else if (label) c.append(el('p', 'lab', it.title));
    if (this.opt.onClose) { const x = ibtn('x', 'close', 'Close ' + it.title, (e) => { e.stopPropagation(); this.opt.onClose(it); }, 14); c.append(x); }
    if (this.opt.actions) { b.oncontextmenu = (e) => { e.preventDefault(); drop(b, this.opt.actions(it)); }; b.onpointerdown = (e) => { if (e.button) return; clearTimeout(this.hold); this.hold = setTimeout(() => { this.ate = true; this.drag = null; drop(b, this.opt.actions(it)); }, 500); }; }
    return c;
  }
  drawGrid() {
    const { W, g, items } = this, sc = this.sc = el('div', 'scroll'), tall = el('i', 'tall'); sc.style.perspective = g.P + 'px'; tall.style.height = g.height + 'px'; sc.append(tall);
    items.forEach((it, i) => { const p = g.at(i), c = this.card(it, g.w, false, true); c.style.left = (W - g.w) / 2 + p.x + 'px'; c.style.top = p.y + 'px'; c.style.transform = css3d({ ...p, x: 0 }); $('.pic', c).onclick = () => this.opt.onOpen(it); sc.append(c); });
    this.box.prepend(sc);
  }
  drawFlow() {
    const { W, g, items, ring } = this, n = items.length; this.step = g.step; if (!this.set) { this.set = 1; this.pos = ring ? 0 : (n - 1) >> 1; } if (!g.loop) this.pos = clamp(Math.round(this.pos), 0, n - 1);
    const f = el('div', 'flow'); f.style.perspective = g.P + 'px'; this.els = items.map((it, i) => { const c = this.card(it, g.w, true); c.style.left = (W - g.w) / 2 + 'px'; c.style.top = g.at(0).y + 'px'; const p = $('.pic', c); p.onclick = () => { const o = this.off(i); Math.abs(o) < .5 ? this.opt.onOpen(it) : this.to(this.pos + o, 1); }; p.onfocus = () => { const o = this.off(i); if (p.matches(':focus-visible') && Math.abs(o) >= .5) this.to(this.pos + o, 1); }; f.append(c); return c; });
    const cap = this.cap = el('div', 'cap'); cap.innerHTML = '<b></b><span></span>'; this.box.prepend(f); f.after(cap); this.place();
  }
  off(i) { return offset(i, this.pos, this.items.length, this.g.loop); }
  place() {
    const n = this.items.length, p = this.pos;
    this.els.forEach((e, i) => { const o = this.off(i), q = this.g.at(o); e.hidden = q.a < .01; if (e.hidden) return; e.style.transform = css3d(q); e.style.zIndex = Math.round(100 + q.d * 9); e.style.opacity = q.a; e.classList.toggle('mid', Math.abs(o) < .5); });
    const c = this.items[this.g.loop ? ((Math.round(p) % n) + n) % n : clamp(Math.round(p), 0, n - 1)]; if (this.cap._c !== c) { this.cap._c = c; this.cap.firstChild.textContent = c.title; this.cap.lastChild.textContent = c.sub; }
  }
  /** Between two arrangements: k 0 is one, k 1 the other. `fly` 0..1 brings the cards in, the open page last seen shrinking into its own. */
  blend(items, from, to, k, pos = 0, fly = 1, top = 0) {
    const W = innerWidth, H = innerHeight, key = [items.length, W, H].join(); let m = this.mo;
    if (!m || m.key !== key || m.items !== items) {
      if (this.stop) this.stop(); this.stop = null; this.box.querySelectorAll('.scroll,.flow,.cap').forEach((e) => e.remove()); this.sc = null; const w = arrange('Carousel', W, H, items.length).w, f = el('div', 'flow'); f.inert = true; m = this.mo = { key, items, w, f, g: {} }; m.els = items.map((it) => { const c = this.card(it, w, true); c.style.left = (W - w) / 2 + 'px'; c.style.top = 0; f.append(c); return c; }); this.box.prepend(f);
    }
    const g = (s) => m.g[s] || (m.g[s] = arrange(s, W, H, items.length)), at = (s, i) => { const G = g(s), q = G.cols ? G.at(i) : G.at(offset(i, pos, items.length, G.loop)), r = G.w / m.w; return { ...q, y: q.y - (G.cols ? top : 0) + (r - 1) * m.w / 1.6, s: q.s * r, r: G.cols ? 0 : 1 }; };
    m.f.style.perspective = mix(g(from).P, g(to).P, k) + 'px';
    items.forEach((it, i) => {
      const a = at(from, i), b = k ? at(to, i) : a, e = m.els[i], q = {}; for (const u in a) q[u] = mix(a[u], b[u], k); /* one card after another, never a block */
      const j = it.on ? 1 : clamp(fly * 1.9 - .5 - (i % 5) * .09, 0, 1), o = j * j * (3 - 2 * j); q.z -= (1 - o) * 900; q.y += (1 - o) * H * .35; q.a *= o; if (it.on) it._q = q;
      e.hidden = q.a < .01; if (e.hidden) return; e.style.transform = `translateY(${q.y}px) ` + css3d(q); e.style.zIndex = Math.round(100 + q.d * 9 + (it.on && fly < 1 ? 60 : 0)); e.style.opacity = q.a; e.children[1].style.opacity = q.r;
    });
    return m;
  }
  /** a new arrangement chosen by hand: the cards walk there */
  change(items, style, done) { const from = this.style, top = this.sc ? this.sc.scrollTop : 0; if (RM.matches || !from || from === style || !items.length || !this.g) { this.draw(items, style); return; } const pos = this.flow ? Math.round(this.pos) : style === 'Carousel' ? 0 : (items.length - 1) >> 1; this.pos = pos; this.set = 1; this.blend(items, from, style, 0, pos, 1, top); this.stop = tween(620, (k) => this.blend(items, from, style, k, pos, 1, top), () => { this.style = null; this.draw(items, style); if (done) done(); }); }
  to(target, tw) {
    if (this.stop) this.stop(); if (!this.g.loop) target = clamp(target, 0, this.items.length - 1); const from = this.pos;
    if (tw || RM.matches) { this.stop = tween(320, (k) => { this.pos = from + (target - from) * k; this.place(); }); return; }
    let v = 0; const k = 180, c = 2 * .82 * Math.sqrt(k); this.stop = run((d) => { for (let i = 0; i < 4; i++) { v += (-k * (this.pos - target) - c * v) * d / 4; this.pos += v * d / 4; } if (Math.abs(v) < .01 && Math.abs(this.pos - target) < .001) { this.pos = target; this.place(); return false; } this.place(); });
  }
  down(e) {
    if (e.button || this.mo || e.target.closest('.x,.add')) return; this.ate = false; if (!this.flow && e.pointerType !== 'mouse') { const mv = (m) => { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 10) off(); }, off = () => { clearTimeout(this.hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); return; }
    if (this.stop) this.stop(); const me = this, s = { x: e.clientX, y: e.clientY, pos: this.pos, top: this.sc ? this.sc.scrollTop : 0, on: false, v: 0, lx: this.flow ? e.clientX : e.clientY, lt: e.timeStamp }; this.drag = s;
    const move = (m) => { if (me.drag !== s) return; const dx = m.clientX - s.x, dy = m.clientY - s.y, main = me.flow ? dx : dy; if (!s.on) { if (Math.hypot(dx, dy) > 8) clearTimeout(me.hold); if (Math.abs(main) < 8) return; s.on = true; me.box.classList.add('drag'); } const q = me.flow ? m.clientX : m.clientY, dt = Math.max(1, m.timeStamp - s.lt); s.v = s.v * .6 + (q - s.lx) / dt * 1000 * .4; s.lx = q; s.lt = m.timeStamp; if (me.flow) { const nx = s.pos - dx / me.step; me.pos = me.g.loop ? nx : clamp(nx, -.4, me.items.length - .6); me.place(); } else me.sc.scrollTop = s.top - dy; };
    const up = (m) => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); clearTimeout(me.hold); me.box.classList.remove('drag'); if (me.drag !== s || !s.on) return; me.drag = null; me.ate = m.type === 'pointerup' && m.pointerType === 'mouse'; setTimeout(() => { me.ate = false; }, 60); if (m.timeStamp - s.lt > 90 || m.type === 'pointercancel') s.v = 0; if (me.flow) me.to(Math.round(me.pos - s.v / me.step * .25)); else if (!RM.matches) { let v = -s.v; const sc = me.sc; let y = sc.scrollTop; me.stop = run((d) => { v *= Math.exp(-d / .325); y += v * d; sc.scrollTop = y; return Math.abs(v) > 12 && sc.isConnected; }); } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
}
/** DropdownMenu on a long press */
let dropEl = null; const closeDrop = () => { if (dropEl) { const b = dropEl._b; dropEl.remove(); dropEl = null; if (b.isConnected) b.focus({ preventScroll: true }); } };
const drop = (b, acts) => { closeDrop(); used(); const r = b.getBoundingClientRect(), d = dropEl = el('div', 'drop'); d._b = b; d.setAttribute('role', 'menu'); acts.forEach(([t, fn]) => { const m = el('button', '', t); m.setAttribute('role', 'menuitem'); m.onclick = () => { closeDrop(); fn(); }; d.append(m); }); d.style.left = clamp(r.left + 12, 8, innerWidth - 168) + 'px'; d.style.top = clamp(r.top + 24, 8, innerHeight - 116) + 'px'; document.body.append(d); d.firstChild.focus({ preventScroll: true }); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* no motor */ } };
addEventListener('pointerdown', (e) => { if (dropEl && !dropEl.contains(e.target)) { closeDrop(); const eat = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 350); } }, true);
const used = () => document.body.classList.add('used');

const land = new WallView($('#wall'), {
  onOpen: (it) => { used(); cur.go(sites[it.key].url); $('#orb').focus({ preventScroll: true }); },
  actions: (it) => { const s = sites[it.key]; return [[s.pinned ? 'Unpin' : 'Pin', () => { s.pinned = !s.pinned; s.hidden = false; wall(); }], ['Remove', () => { s.hidden = true; s.pinned = false; wall(); }]]; },
});
const siteItems = () => ranked().map((s) => ({ key: s.host, title: s.title, sub: UrlInput.pretty(s.url), thumb: thumbOf(s.host), on: s.pinned }));
const wall = () => land.draw(siteItems(), set.wall);
const setWall = (k) => { set.wall = k; if (onPage()) land.set = 0; else land.change(siteItems(), k); segs(); };
/** Segmented, from ui/Theme.kt */
const segmented = (opts, sel, label, fn, name) => { const d = el('div', 'seg'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); opts.forEach((o) => { const b = el('button', '', label(o)); b.setAttribute('aria-pressed', o === sel); b.onclick = () => { d.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); fn(o); }; d.append(b); }); return d; };
const segs = () => { const s = segmented(Object.keys(STYLES), set.wall, (k) => k, setWall, 'Landing'), had = document.activeElement && document.activeElement.closest && document.activeElement.closest('#style'); $('#style').replaceChildren(s); if (had) $('[aria-pressed=true]', s).focus({ preventScroll: true }); };

/* ---- the orb: ui/Orb.kt ---- */
const ORB = 54, M = 16, orb = $('#orb'); let dx = 0, dy = 0, orbStop = null;
const base = (c) => [c.r ? innerWidth - M - ORB : M, c.b ? innerHeight - M - ORB : M];
const putOrb = () => { const [x, y] = base(set.corner); orb.style.transform = `translate(${x + dx}px,${y + dy}px)`; };
const corner = (c) => { const [ox, oy] = base(set.corner), [nx, ny] = base(c); dx += ox - nx; dy += oy - ny; set.corner = c; document.body.dataset.v = c.b ? 'b' : 't'; document.body.dataset.h = c.r ? 'r' : 'l'; };
const settle = () => { const fx = dx, fy = dy; if (orbStop) orbStop(); orbStop = tween(320, (k) => { dx = fx * (1 - k); dy = fy * (1 - k); putOrb(); }); };
orb.addEventListener('pointerdown', (e) => {
  if (e.button) return; orb.setPointerCapture(e.pointerId); if (orbStop) orbStop(); const s = { x: e.clientX - dx, y: e.clientY - dy, X: e.clientX, Y: e.clientY, on: false }; let held = false;
  const hold = setTimeout(() => { held = true; done(); openTabs(); }, 500);
  const move = (m) => { if (held) return; if (!s.on && Math.hypot(m.clientX - s.X, m.clientY - s.Y) < 8) return; s.on = true; clearTimeout(hold); orb.classList.add('drag'); dx = m.clientX - s.x; dy = m.clientY - s.y; putOrb(); };
  const done = () => { clearTimeout(hold); orb.classList.remove('drag'); orb.removeEventListener('pointermove', move); orb.removeEventListener('pointerup', up); orb.removeEventListener('pointercancel', up); };
  const up = (m) => { done(); if (held) return; orb._skip = true; setTimeout(() => { orb._skip = false; }, 60); if (!s.on) { if (m.type === 'pointerup') expand(); else settle(); return; } const [bx, by] = base(set.corner); corner(nearest(bx - M + dx + ORB / 2, by - M + dy + ORB / 2, innerWidth - 2 * M, innerHeight - 2 * M)); settle(); };
  orb.addEventListener('pointermove', move); orb.addEventListener('pointerup', up); orb.addEventListener('pointercancel', up);
});
orb.onclick = (e) => { if (!orb._skip && e.detail === 0) expand(); };
orb.oncontextmenu = (e) => { e.preventDefault(); };
orb.onkeydown = (e) => { const c = { ArrowLeft: { r: false }, ArrowRight: { r: true }, ArrowUp: { b: false }, ArrowDown: { b: true } }[e.key]; if (c) { e.preventDefault(); corner({ ...set.corner, ...c }); settle(); } else if (e.key === 'ContextMenu') openTabs(); };

/* ---- the pill and the site menu ---- */
const pill = $('#pill'); let open = false, menuOpen = false, overlay = null;
const collapse = (quiet) => { if (!open) return; open = menuOpen = false; pill.replaceChildren(); sync(); if (quiet !== true) orb.focus({ preventScroll: true }); };
const coarse = matchMedia('(pointer:coarse)');
const expand = (quiet) => {
  if (!quiet) used(); open = true; menuOpen = false; const { r, b } = set.corner; pill.className = `${b ? 'b' : 't'} ${r ? 'r' : 'l'}`;
  const scrim = el('div', 'scrim'), col = el('div', 'col'), above = el('div', 'above'), row = el('form', 'row'), fld = el('div', 'field'), inp = el('input'); scrim.onclick = () => collapse(); row.onsubmit = (e) => { e.preventDefault(); go(inp.value); };
  Object.assign(inp, { type: 'text', inputMode: 'url', enterKeyHint: 'go', autocapitalize: 'off', autocomplete: 'off', spellcheck: false, value: onPage() ? cur.url : '' }); inp.setAttribute('aria-label', 'Address');
  const go = (t) => { collapse(); submit(t); }, gob = ibtn('round lit', 'fwd', 'Go', () => go(inp.value)), ham = ibtn('round', 'menu', 'Site menu', () => { menuOpen = !menuOpen; fill(); }); pill._menu = (on) => { if (menuOpen !== on) { menuOpen = on; fill(); } };
  const clr = ibtn('clr', 'close', 'Clear', () => { inp.value = ''; fill(); inp.focus({ preventScroll: true }); }, 18); fld.append(inp, clr); row.append(...(r ? [ham, fld, gob] : [gob, fld, ham])); col.append(...(b ? [above, row] : [row, above])); pill.append(scrim, col); pill._fill = () => fill();
  const fill = () => {
    ham.innerHTML = icon(menuOpen ? 'close' : 'menu'); ham.setAttribute('aria-expanded', menuOpen); clr.hidden = !inp.value; const q = inp.value.trim().toLowerCase(), y = $('.rows', above) ? $('.rows', above).scrollTop : 0, f = above.contains(document.activeElement) ? document.activeElement.dataset.k : null; above.replaceChildren();
    if (menuOpen) { above.append(siteMenu()); const rows = $('.rows', above); rows.scrollTop = y; if (f) { const k = $(`[data-k="${f}"]`, above); if (k) k.focus({ preventScroll: true }); } } else if (q && !(onPage() && inp.value === cur.url)) { const l = ranked(200).filter((s) => s.host.includes(q) || s.title.toLowerCase().includes(q)).slice(0, 5); if (l.length) { const p = el('div', 'panel sug'); l.forEach((s) => { const x = el('button', 'mrow'); x.append(el('b', '', s.title), el('span', '', UrlInput.pretty(s.url))); x.onclick = () => go(s.url); p.append(x); }); above.append(p); } }
  };
  inp.oninput = fill; fill(); sync(); if (quiet) return; if (coarse.matches) ham.focus({ preventScroll: true }); else { inp.focus({ preventScroll: true }); inp.select(); }
};
const mrow = (label, detail, fn, trail, k) => { const w = el('div', 'mwrap'), b = el('button', 'mrow'); b.dataset.k = k || label; const t = el('span', 'tx'); t.append(el('b', '', label)); if (detail) t.append(el('small', '', detail)); b.append(t); b.onclick = fn; w.append(b); if (trail) w.append(trail); return w; };
const toggle = (label, on, detail, fn) => { const w = mrow(label, detail, () => fn(!on)), b = w.firstChild; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.append(el('i', 'sw')); return w; };
const siteMenu = () => {
  const p = el('div', 'panel'), nav = el('div', 'nav'), rows = el('div', 'rows'), t = cur, pg = onPage(), r = ruleOf(t.host), nb = (k, l, on, fn) => { const b = ibtn('ni', k, l, fn); b.disabled = !on; b.dataset.k = k; nav.append(b); };
  nb('back', 'Back', pg || (t.landing && !!t.url), () => { collapse(); back(); }); nb('fwd', 'Forward', pg && t.at < t.hist.length - 1, () => { collapse(); t.load(t.hist[++t.at]); }); nb('reload', 'Reload', pg, () => { collapse(); t.load(t.url); }); nb('home', 'Home', true, () => { collapse(); goHome(); });
  const tc = el('button', 'ni'); tc.append(el('i', 'tc', tabs.length)); tc.setAttribute('aria-label', `Tabs, ${tabs.length} open`); tc.onclick = () => { collapse(); openTabs(); }; nav.append(tc);
  if (pg) {
    rows.append(el('p', 'host', t.host || ''));
    if (t.site) {
      const al = el('button', 'always', 'Always'); al.setAttribute('aria-pressed', r.nakd); al.setAttribute('aria-label', 'Always strip this site'); al.onclick = () => { collapse(); setNakd(!r.nakd, true); sync(); };
      rows.append(mrow('Zappr', 'Tap or search elements to zap', () => { collapse(); startZap(); }), mrow('Customize', 'Site CSS, dark, fonts, zapped elements', () => { collapse(); customize(); }), mrow('Nakd', r.nakd ? 'Always stripped here' : 'Strip this page of its CSS', () => { collapse(); setNakd(!(t.nakdNow || r.nakd), false); sync(); }, al),
        toggle('Block ads & trackers', set.adblock && !r.adblockOff, t.blocked > 0 ? `${t.blocked} blocked on this page` : null, (on) => { updateRule(() => ({ adblockOff: !on })); t.load(t.url); pill._fill(); }), toggle('JavaScript', !r.jsOff, null, (on) => { updateRule(() => ({ jsOff: !on })); t.load(t.url); pill._fill(); }),
        mrow('Pin to landing', null, () => { collapse(); const s = sites[t.host]; if (s) { s.pinned = true; s.hidden = false; } }));
    }
  }
  rows.append(mrow('Settings', null, () => { collapse(); settings(); })); p.append(nav, rows); return p;
};

/* ---- sheets: ui/Sheets.kt ---- */
const over = $('#over'); const closeOver = (quiet) => { if (!overlay) return; if (tabWall && tabWall.stop) tabWall.stop(); overlay = null; over.replaceChildren(); over.className = ''; sync(); if (quiet !== true && !open && !zap.on) orb.focus({ preventScroll: true }); };
const sheet = (title, build) => { overlay = 'sheet'; over.className = 'sheet'; const dim = el('div', 'dim'), p = el('div', 'panel sh'), h = el('div', 'shh'), body = el('div', 'rows'); dim.onclick = () => closeOver(); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', title); h.append(el('h2', '', title), ibtn('ni', 'close', 'Close', () => closeOver())); p.append(h, body); const draw = () => { const y = body.scrollTop, a = body.contains(document.activeElement) && document.activeElement.dataset.k; body.replaceChildren(); build(body, draw); body.scrollTop = y; if (a) { const k = $(`[data-k="${CSS.escape(a)}"]`, body); if (k) k.focus({ preventScroll: true }); } }; over.replaceChildren(dim, p); draw(); sync(); $('.ni', h).focus({ preventScroll: true }); };
const lab = (t) => el('h3', 'sec', t);
const settings = () => sheet('Settings', (b, draw) => {
  const C = [['Top left', '↖', 0, 0], ['Top right', '↗', 1, 0], ['Bottom left', '↙', 0, 1], ['Bottom right', '↘', 1, 1]], now = C.find((c) => !!c[2] === set.corner.r && !!c[3] === set.corner.b), sg = segmented(C, now, (c) => c[1], (c) => { corner({ r: !!c[2], b: !!c[3] }); settle(); }, 'Orb'); sg.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-label', C[i][0]));
  b.append(lab('Orb'), sg, lab('Landing'), segmented(Object.keys(STYLES), set.wall, (k) => k, setWall, 'Landing'), lab('Search'), segmented(Object.keys(ENGINES), set.engine, (k) => k.slice(0, 10), (k) => { set.engine = k; }, 'Search'), lab('Blocking'),
    toggle('Block ads & trackers', set.adblock, `${engine.networkRuleCount} rules · ${session} blocked this session`, (v) => { set.adblock = v; refresh(); draw(); }), toggle('Hide ad spaces & nags', set.cosmetic, 'Cosmetic filtering', (v) => { set.cosmetic = v; refresh(); draw(); }),
    lab('Data'), mrow('Clear browsing data', 'History, top sites, cookies, cache', () => { seed(); if (!onPage()) wall(); draw(); }), el('p', 'foot', 'brwsr'));
});
const customize = (prefill) => {
  let global = false, css = ruleOf(cur.host).css; if (prefill) { css = (css.trimEnd() + `\n\n${prefill} {\n  \n}\n`).trimStart(); updateRule(() => ({ css })); }
  sheet(cur.host, (b, draw) => {
    const r = ruleOf(cur.host), tg = (k, l, d) => toggle(l, r[k], d, (v) => { updateRule(() => ({ [k]: v })); if (k === 'unstick' && !v) cur.load(cur.url); draw(); });
    const sl = el('input', 'range'), sz = lab(`Text size  ${r.textZoom}%`); Object.assign(sl, { type: 'range', min: 50, max: 200, step: 5, value: r.textZoom }); sl.setAttribute('aria-label', 'Text size'); sl.oninput = () => { updateRule(() => ({ textZoom: +sl.value })); zoom(); sz.textContent = `Text size  ${sl.value}%`; };
    const zoom = () => { const z = ruleOf(cur.host).textZoom / 100; cur.view.style.setProperty('--t', z + 'px'); cur.view.style.fontSize = 16 * z + 'px'; };
    b.append(lab('Look'), tg('dark', 'Dark'), tg('unstick', 'Unstick', 'Un-pin sticky headers and nag bars'), tg('hideImages', 'Hide images'), lab('Font'), segmented(Object.keys(FONTS), r.font, (k) => k, (k) => updateRule(() => ({ font: k })), 'Font'), sz, sl);
    if (r.zaps.length || r.textZaps.length) { b.append(lab('Zapped')); const rm = (t, fn) => { const w = el('div', 'zr'); w.append(el('code', '', t), ibtn('ni', 'close', 'Bring back ' + t, () => { fn(); cur.root.querySelectorAll('[data-brwsr-zapped]').forEach((e) => e.removeAttribute('data-brwsr-zapped')); refresh(); draw(); }, 18)); b.append(w); }; r.zaps.forEach((z) => rm(z, () => updateRule((q) => ({ zaps: q.zaps.filter((x) => x !== z) })))); r.textZaps.forEach((z) => rm(`“${z.t}”${z.u ? `  ↑${z.u}` : ''}`, () => updateRule((q) => ({ textZaps: q.textZaps.filter((x) => x !== z) })))); }
    const ta = el('textarea'); ta.spellcheck = false; ta.placeholder = 'body { max-width: 40em; margin: auto }'; ta.value = css; ta.setAttribute('aria-label', 'CSS'); ta.oninput = () => { if (global) { set.globalCss = ta.value; refresh(); } else { css = ta.value; updateRule(() => ({ css })); } };
    b.append(lab('CSS'), segmented([false, true], global, (g) => (g ? 'All sites' : 'This site'), (g) => { global = g; ta.value = g ? set.globalCss : css; }, 'CSS for'), ta, el('p', 'note', 'Applies live as you type.'), mrow('Reset this site', null, () => { css = ''; const { [cur.host]: _, ...rest } = rules; rules = rest; zoom(); cur.load(cur.url); draw(); }));
  });
};

/* ---- tabs: the same wall, with a close mark ---- */
const tabItems = () => tabs.map((t) => ({ key: String(t.id), title: t.title || t.host || 'New tab', sub: t.url ? UrlInput.pretty(t.url) : '', thumb: t.url && t.site ? t.thumb || thumbOf(t.host) : null, on: t === cur, t }));
const tabsView = () => tabWall.draw(tabItems(), set.wall);
let tabWall = null;
const openTabs = (quiet) => {
  if (!quiet) used(); if (open) collapse(quiet); cur.capture(); overlay = 'tabs'; over.className = 'wall'; over.replaceChildren(); const box = el('div', 'fill wallbox'); over.append(box);
  tabWall = new WallView(box, { onOpen: (it) => { select(it.t); showPage(); closeOver(); }, onClose: (it) => { closeTab(it.t); tabsView(); sync(); } }); tabWall.set = 1; tabWall.pos = tabs.indexOf(cur);
  box.append(ibtn('round add', 'add', 'New tab', () => { newTab(); closeOver(); })); if (quiet) { sync(); return; } tabsView(); sync(); const f = $('.on .pic', box); if (f) f.focus({ preventScroll: true });
};

/* ---- Zappr: the app's own zappr.js in the page, ui/ZapprBar.kt here ---- */
const zap = { on: false, desc: null, similar: 0, count: -1, mode: 'none', up: 0, searching: false, q: '' }, bar = $('#zap');
const TOUCH = { touchstart: 'mousedown', touchmove: 'mousemove', touchend: 'mouseup' };
const startZap = () => { if (!cur.win) return; Object.assign(zap, { on: true, desc: null, similar: 0, count: -1, mode: 'none', up: 0, searching: false, q: '' }); const r = cur.root, on = (v) => (t, f, o) => { r[v](t, f, o); if (TOUCH[t]) r[v](TOUCH[t], f, o); }; zapprJs(cur.win, cur.fdoc, on('addEventListener'), on('removeEventListener')); sync(); drawZap(); };
const stopZap = () => { zap.on = false; bar.replaceChildren(); if (cur.win && cur.win.__brwsrZappr) cur.win.__brwsrZappr.stop(); sync(); };
const zapMsg = (o) => { if (o.type === 'select') { zap.desc = o.desc; zap.similar = o.similarCount; zap.count = -1; } else zap.desc = null; drawZap(); };
const chip = (t, fn, on = true, acc) => { const b = el('button', 'chip' + (acc ? ' acc' : ''), t); b.disabled = !on; b.onclick = fn; return b; };
const drawZap = () => {
  if (!zap.on) return; const z = cur.win.__brwsrZappr, p = el('div', 'panel'), row = el('div', 'chips'), again = bar.contains(document.activeElement) && document.activeElement.textContent;
  const search = (q, up) => { zap.q = q; zap.up = up; const o = JSON.parse(z.search(q, up)); zap.count = o.count; zap.mode = o.mode; };
  if (zap.searching) {
    const inp = el('input', 'zq'), info = el('span', 'zi'); Object.assign(inp, { type: 'text', placeholder: '.selector  or  text on the page', value: zap.q, autocapitalize: 'off', autocomplete: 'off', spellcheck: false }); inp.setAttribute('aria-label', 'Find by selector or text');
    const draw = () => { info.textContent = zap.count < 0 ? '' : `${zap.count} ${zap.mode === 'css' ? 'matches' : 'found'}`; row.replaceChildren(info); if (zap.mode === 'text') { row.append(chip(`Wider ↑${zap.up}`, () => { search(zap.q, zap.up + 1); draw(); })); if (zap.up > 0) row.append(chip('Narrower', () => { search(zap.q, zap.up - 1); draw(); })); } row.append(chip('Zap all', () => { const raw = z.zapSearch(); if (raw) { const o = JSON.parse(raw); if (o.type === 'css') updateRule((r) => (o.selector.trim() && !r.zaps.includes(o.selector) ? { zaps: [...r.zaps, o.selector] } : {})); else updateRule((r) => ({ textZaps: [...r.textZaps, { t: o.text, u: o.up }] })); } zap.count = -1; draw(); }, zap.count > 0, 1), chip('Tap', () => { search('', 0); zap.searching = false; zap.desc = null; drawZap(); })); };
    let t = 0; inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { search(inp.value, 0); draw(); }, 250); }; p.append(inp, row); draw(); bar.replaceChildren(p); inp.focus({ preventScroll: true }); return;
  }
  const has = zap.desc != null, info = el('p', 'zd' + (has ? ' mono' : ''), has ? zap.desc : 'Tap any element on the page'); info.setAttribute('aria-live', 'polite');
  const zp = (all) => { const s = z.zap(all); if (s) updateRule((r) => (r.zaps.includes(s) ? {} : { zaps: [...r.zaps, s] })); zap.desc = null; drawZap(); }, ic = (k, l, on, fn) => { const b = ibtn('chip ic', k, l, fn); b.disabled = !on; return b; };
  row.append(ic('up', 'Parent', has, () => z.parent()), ic('down', 'Child', has, () => z.child()), chip('Zap', () => zp(false), has, 1)); if (zap.similar > 1 && has) row.append(chip(`Zap all ${zap.similar} alike`, () => zp(true))); row.append(chip('Style', () => { const s = z.selector(false); stopZap(); customize(s); }, has), ic('search', 'Search', true, () => { zap.searching = true; zap.q = ''; zap.count = -1; drawZap(); }), ic('check', 'Done', true, stopZap));
  p.append(info, row); bar.replaceChildren(p); if (again) { const k = [...row.children].find((x) => x.textContent === again && !x.disabled); if (k) k.focus({ preventScroll: true }); }
};

/* ---- the screen: ui/BrwsrScreen.kt ---- */
let shown = null; const arc = $('#orb circle'), ARC = 2 * Math.PI * 25.75; arc.style.strokeDasharray = ARC;
function sync(light) {
  if (!cur) return; const pg = onPage(), t = cur; tabs.forEach((x) => { x.view.hidden = x !== t || !pg; });
  document.body.dataset.s = overlay ? 'over' : zap.on ? 'zap' : open ? 'pill' : pg ? 'page' : 'wall';
  const key = pg ? 'page' : 'wall'; if (shown !== key) { shown = key; $('#wall').hidden = pg; if (!pg) wall(); }
  const p = pg ? t.progress : 100, on = p > 0 && p < 100; arc.style.strokeDashoffset = ARC * (1 - p / 100); orb.classList.toggle('busy', on); orb.classList.toggle('warn', pg && !!t.url && t.url.startsWith('http://'));
  const ic = pg ? (t.site ? t.site.icon : esc((t.host || '').slice(0, 1).toUpperCase())) : ''; if (orb._ic !== ic) { orb._ic = ic; $('#orb .lens').innerHTML = ic; }
  orb.setAttribute('aria-label', pg ? `Address and site menu. ${on ? 'Loading ' : ''}${t.title}` : 'Address and site menu'); $('#web').inert = !!overlay || open; $('#wall').inert = !!overlay || open; $('#style').inert = !!overlay || open || pg; const mk = `${t.id}|${t.blocked}|${t.at}`; if (light && open && menuOpen && pill._mk !== mk) pill._fill(); pill._mk = mk;
}
/* keep a page's own scrolling inside the page, never the page around this frame */
Element.prototype.scrollIntoView = function () { let s = this.parentElement; while (s && !(s.tagName === 'HTML' && s !== document.documentElement) && !s.classList.contains('scroll')) s = s.parentElement; if (!s) return; const a = this.getBoundingClientRect(), b = s.getBoundingClientRect(); s.scrollTo({ top: s.scrollTop + a.top - b.top - (b.height - a.height) / 2, behavior: RM.matches ? 'auto' : 'smooth' }); };
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (dropEl) closeDrop(); else if (overlay) closeOver(); else if (zap.on) stopZap(); else if (open) collapse(); else if (onPage()) back(); else return; e.preventDefault(); });
let rs = 0, sz = ''; addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { putOrb(); if (scene && !document.body.classList.contains('used')) { if (SCENES[scene].at) SCENES[scene].at(st); return; } const k = innerWidth + 'x' + innerHeight; if (k === sz) return; sz = k; if (!onPage()) wall(); if (overlay === 'tabs') tabsView(); }); });
/* ---- a page around this frame may tell the story: it names a scene and how far through it is. Every scene can be scrubbed both ways. ---- */
let scene = null, st = 0, dressed = '';
const PAPER = 'marrowbypost.example', ROOM = 'quillonrow.example', sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const tabFor = (host) => tabs.find((t) => t.url && t.host === host) || newTab(bySite[host].url, false);
const clean = () => { if (tabWall && tabWall.stop) tabWall.stop(); closeDrop(); if (zap.on) stopZap(); collapse(true); closeOver(true); rules = {}; tabs.forEach((t) => { t.view.removeAttribute('inert'); ['transform', 'opacity', 'clip-path', 'transform-origin', 'z-index'].forEach((k) => t.view.style.removeProperty(k)); }); if (set.corner.r !== true || set.corner.b !== true) { corner({ r: true, b: true }); settle(); } };
const show = (host, dirty) => { const t = tabFor(host); if (cur !== t) select(t); if (dirty) rules = { [host]: { ...NEW, adblockOff: true } }; t.instant(bySite[host].url, dirty); t.doc.html.scrollTop = 0; };
let lifts = null;
const SCENES = {
  bars: { on() { show(PAPER, true); } },
  orb: { on() { show(PAPER, true); }, at(t) { if (t > .3) { if (!open) expand(true); pill._menu(t > .56); } else collapse(true); } },
  /* what the filter refuses, taken off the page one piece at a time */
  lift: {
    on() { show(PAPER, true); const r = cur.root, q = (s) => $(s, r); lifts = [q('.newsletter-popup'), q('.cookie-banner'), ...['top', 'side', 'mid', 'chum'].map((n) => q(`[data-slot=${n}]`))].map((e, i) => { e.hidden = false; const fixed = i < 2; return { e, fixed, h: fixed ? 0 : e.offsetHeight, side: i % 2 ? 1 : -1 }; }); window.tell && window.tell({ ledger: verdicts(PAPER).map((v) => ({ host: v.host, no: v.no, never: v.never })) }); },
    at(t) {
      const n = lifts.length, H = innerHeight, page = cur.doc.html, u = t * 1.12 * n - .2; if (!lifts[0].e.isConnected) return;
      lifts.forEach((l, i) => { const k = clamp((u - i) / 1.15, 0, 1), f = k * k, g = sm(.45, 1, k), a = l.fixed ? l.e : l.e.firstElementChild ? l.e : null; if (!a) return; const rot = l.side * 9 * f, y = -f * H * .95; l.e.style.zIndex = 40 - i; l.e.style.opacity = 1 - sm(.55, 1, k); l.e.style.visibility = k >= 1 ? 'hidden' : ''; if (l.fixed) l.e.style.transform = `${i ? '' : 'translateX(-50%) '}translateY(${y}px) rotate(${rot}deg)`; else { l.e.style.position = 'relative'; l.e.style.transform = `translateY(${y}px) rotate(${rot}deg)`; l.e.style.marginBottom = -g * (l.h + (l.gap || (l.gap = 26))) + 'px'; } });
      /* keep the piece that is leaving in view, then come back up to a clean front page */
      const stop = lifts.map((l) => (l.fixed ? 0 : Math.max(0, l.e.offsetTop - H * .3))), j = clamp(u + .35, 0, n - 1), a = Math.floor(j), y = mix(stop[a], stop[Math.min(n - 1, a + 1)], sm(0, 1, j - a)); page.scrollTop = y * (1 - sm(.9, 1, t));
    },
  },
  /* the open page shrinks into its place on the wall, the wall closes into a ring, the ring turns */
  wall: {
    on() { show(PAPER, false); SITES.forEach((s) => tabFor(s.host)); set.wall = 'Curved'; for (let i = tabs.length - 1; i >= 0; i--) if (!tabs[i].url && tabs.length > 8) { tabs[i].view.remove(); tabs.splice(i, 1); } this.items = null; openTabs(true); over.firstChild.classList.add('told'); this.items = tabItems(); this.home = this.items.findIndex((i) => i.on); },
    at(t) {
      const n = this.items.length, fly = sm(0, .3, t), k = sm(.44, .62, t), turn = sm(.64, 1, t) * 3, v = cur.view, W = innerWidth, H = innerHeight, m = tabWall.blend(this.items, 'Curved', 'Carousel', k, this.home + turn, fly); set.wall = k > .5 ? 'Carousel' : 'Curved'; tabWall.pos = this.home + Math.round(turn); tabWall.set = 1; tabWall.style = set.wall;
      const on = this.items[this.home], q = on._q, G = arrange('Curved', W, H, n), [a, b] = project({ ...q, s: q.s }, m.w, m.w / .8, G.P, H / 2), L = W / 2 + Math.min(a.x, b.x), w = Math.abs(b.x - a.x), T = H / 2 + (a.t + b.t) / 2, s = mix(1, w / W, fly);
      over.firstChild.style.opacity = sm(0, .5, fly); v.hidden = fly >= 1; v.style.zIndex = 20; v.style.transformOrigin = '0 0'; v.style.transform = `translate(${mix(0, L, fly)}px,${mix(0, T, fly)}px) scale(${s})`; v.style.clipPath = `inset(0 0 ${mix(0, Math.max(0, 100 - W * 125 / H), fly)}% 0 round ${fly * 10 / s}px)`; v.style.opacity = 1 - sm(.62, .95, fly); $('#web').style.zIndex = fly < 1 ? 8 : ''; document.body.classList.toggle('shrinking', fly < 1);
    },
    hand() { cur.view.removeAttribute('style'); over.firstChild.style.opacity = ''; over.firstChild.classList.remove('told'); $('#web').style.zIndex = ''; document.body.classList.remove('shrinking'); tabsView(); },
    off() { $('#web').style.zIndex = ''; document.body.classList.remove('shrinking'); },
  },
  /* Customize and Nakd, one after another, on one shop */
  dress: { on() { show(ROOM, false); dressed = ''; }, at(t) { const r = { dark: t > .16, font: t > .36 ? 'Serif' : 'Site', textZoom: t > .55 ? 130 : 100, nakd: t > .78 }, k = JSON.stringify(r); if (k === dressed) return; const was = dressed.includes('"nakd":true'); dressed = k; rules = { [ROOM]: { ...NEW, ...r } }; if (was && !r.nakd) cur.instant(cur.url, false); cur.view.style.setProperty('--t', r.textZoom / 100 + 'px'); cur.view.style.fontSize = 16 * r.textZoom / 100 + 'px'; refresh(); } },
};
const deep = (x, y) => { let e = document.elementFromPoint(x, y); while (e && e.shadowRoot) { const i = e.shadowRoot.elementFromPoint(x, y); if (!i || i === e) break; e = i; } return e; };
window.onset = (o) => {
  if (STYLES[o.style]) { const live = overlay === 'tabs'; if (live) { if (scene && SCENES[scene].hand) SCENES[scene].hand(); set.wall = o.style; tabWall.change(tabItems(), o.style); segs(); } else setWall(o.style); }
  if (bySite[o.open]) { clean(); cur.go(bySite[o.open].url); } if (o.home) { clean(); goHome(); }
  if (o.scene && SCENES[o.scene]) { if (scene !== o.scene || o.fresh) { if (scene && SCENES[scene].off) SCENES[scene].off(); clean(); scene = o.scene; document.body.classList.add('staged'); SCENES[scene].on(); } st = o.t || 0; if (SCENES[scene].at) SCENES[scene].at(st); }
  if (o.hand) { if (scene && SCENES[scene].hand) SCENES[scene].hand(); used(); if (o.hand.length) { const e = deep(...o.hand), b = e && (e.closest('button,a,input,[role=switch]') || e); if (b) { if (b.focus && b.tagName === 'INPUT') b.focus(); b.click(); } } }
};

newTab(bySite['brothwick.example'].url, false); newTab(bySite['loudumbrella.example'].url, false); newTab();
corner(set.corner); dx = dy = 0; putOrb(); segs(); sync();
if (window.__test) window.__test({ get cur() { return cur; }, tabs, set, land, engine, sync, get rules() { return rules; }, expand, zap });
