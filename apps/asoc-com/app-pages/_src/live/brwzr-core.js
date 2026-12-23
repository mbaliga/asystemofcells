// Ported line for line from brwsr: core/Geometry.kt, core/Hosts.kt, core/UrlInput.kt, adblock/FilterEngine.kt.
export const nearest = (x, y, w, h) => ({ r: x > w / 2, b: y > h / 2 });
const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
export const ROTATION_SIGN = 1;
export const curvedYaw = (col, cols, maxDeg = 24) => { if (cols <= 1) return 0; const c = (cols - 1) / 2; return ROTATION_SIGN * (col - c) / c * maxDeg; };
export const coverflow = (offset, sideDeg = 62) => {
  const a = Math.abs(offset), t = Math.min(a, 1);
  const translate = a <= 1 ? .62 * a : .62 + .28 * (a - 1);
  return { yaw: ROTATION_SIGN * sign(offset) * sideDeg * t, scale: 1 - .18 * t, translateFactor: sign(offset) * translate, z: -a };
};
const mod = (a, n) => ((a % n) + n) % n;
export const carouselAngle = (i, n, rot) => (n === 0 ? 0 : mod(i * 360 / n + rot + 180, 360) - 180);

const SECOND = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'nic', 'mil', 'ltd', 'plc']);
export const Hosts = {
  hostOf(url) { try { return new URL(url.trim()).hostname.toLowerCase().replace(/\.+$/, '').replace(/^www\./, '') || null; } catch (e) { return null; } },
  registrable(host) { const l = host.toLowerCase().replace(/\.+$/, '').split('.'); if (l.length <= 2) return l.join('.'); return l.slice(-(l[l.length - 1].length === 2 && SECOND.has(l[l.length - 2]) ? 3 : 2)).join('.'); },
  isThirdParty: (r, p) => p != null && Hosts.registrable(r) !== Hosts.registrable(p),
  suffixes(host) { const o = []; let h = host; for (;;) { o.push(h); const d = h.indexOf('.'); if (d < 0) break; h = h.slice(d + 1); } return o; },
  displayName(host) { const s = Hosts.registrable(host).split('.')[0]; return s.charAt(0).toUpperCase() + s.slice(1); },
};

export const ENGINES = { DuckDuckGo: 'https://duckduckgo.com/?q=%s', Startpage: 'https://www.startpage.com/do/search?q=%s', Brave: 'https://search.brave.com/search?q=%s', Google: 'https://www.google.com/search?q=%s', Kagi: 'https://kagi.com/search?q=%s' };
const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/, HOSTLIKE = /^(localhost|[\p{L}0-9-]+(\.[\p{L}0-9-]+)+|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/u, IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
export const UrlInput = {
  resolve(raw, engine) {
    const text = raw.trim(), search = () => ENGINES[engine].replace('%s', () => encodeURIComponent(text).replace(/%20/g, '+').replace(/[!'()~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()));
    if (!text) return '';
    if (text.includes(' ')) return search();
    if (SCHEME.test(text)) { if (['http', 'https', 'file', 'about', 'data', 'javascript'].includes(text.split(':')[0].toLowerCase())) return text; if (!HOSTLIKE.test(text)) return search(); }
    if (HOSTLIKE.test(text)) {
      const host = text.split('/')[0].split('?')[0].split('#')[0].split(':')[0], tld = host.includes('.') ? host.slice(host.lastIndexOf('.') + 1) : '', local = host === 'localhost' || IPV4.test(host);
      if (!local && (tld.length < 2 || /^\d+$/.test(tld))) return search();
      return (local ? 'http://' : 'https://') + text;
    }
    return search();
  },
  pretty: (u) => u.replace(/^https:\/\//, '').replace(/^http:\/\//, '').replace(/^www\./, '').replace(/\/+$/, ''),
};

const KEYED = /^[.#][A-Za-z_-][\w-]*(?![\w-])/, BARE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i, DOMAIN_ONLY = /^\|\|([a-z0-9.-]+)\^?\|?$/i, TOKEN = /[a-z0-9%]{3,}/g;
const S = (s) => new Set(s.split(' '));
const LOCAL = S('localhost localhost.localdomain local broadcasthost ip6-localhost ip6-loopback 0.0.0.0');
const UNSUPPORTED = S('redirect redirect-rule csp removeparam queryprune rewrite replace header permissions urltransform uritransform to method denyallow badfilter empty mp4 generichide ghide elemhide ehide specifichide shide genericblock jsonprune urlskip cookie stealth app network content extension jsinject hls ipaddress');
const PAGE_TYPES = S('document doc popup popunder all'), RES_TYPES = S('script image stylesheet css xmlhttprequest xhr subdocument frame media font object other ping websocket webrtc beacon object-subrequest'), IGNORED = S('important match-case strict1p strict3p inline-script inline-font');
const domainOnly = (p) => { const m = DOMAIN_ONLY.exec(p); return m && m[1].includes('.') ? m[1].toLowerCase() : null; };
const isRe = (p) => p.length > 2 && p.startsWith('/') && p.endsWith('/');
export const literalTokens = (pattern) => {
  if (isRe(pattern)) return [];
  const p = pattern.toLowerCase(), out = [];
  for (const m of p.matchAll(TOKEN)) { const b = m.index - 1, a = m.index + m[0].length; if (b >= 0 && p[b] !== '*' && a < p.length && p[a] !== '*') out.push(m[0]); }
  return out;
};
export const toRegex = (pattern) => {
  try {
    if (isRe(pattern)) return new RegExp(pattern.slice(1, -1), 'i');
    let p = pattern.toLowerCase(), s = '';
    if (p.startsWith('||')) { s = '^[a-z][a-z0-9+.-]*://([^/?#]*\\.)?'; p = p.slice(2); } else if (p.startsWith('|')) { s = '^'; p = p.slice(1); }
    const end = p.endsWith('|'); if (end) p = p.slice(0, -1);
    for (const c of p) s += c === '*' ? '.*' : c === '^' ? '(?:[^a-z0-9_.%-]|$)' : ('\\.+?()[]{}$|/'.includes(c) ? '\\' : '') + c;
    return new RegExp(s + (end ? '$' : ''));
  } catch (e) { return null; }
};
const urlHost = (url) => {
  const st = url.indexOf('://'); if (st <= 0) return null;
  let h = url.slice(st + 3).split(/[/?#]/)[0]; h = h.slice(h.lastIndexOf('@') + 1); if (h.startsWith('[')) return h;
  return h.split(':')[0].replace(/\.+$/, '') || null;
};
const push = (m, k, v) => { const l = m.get(k); l ? l.push(v) : m.set(k, [v]); };

export class Builder {
  constructor() { Object.assign(this, { blocked: new Set(), allowed: new Set(), bi: new Map(), bu: [], ai: new Map(), au: [], generic: new Set(), site: new Map(), siteEx: new Map(), freq: new Map(), pending: [], skipped: 0 }); }
  addList(t) { t.split(/\r?\n/).forEach((l) => this.addLine(l)); return this; }
  addLine(raw) {
    const line = raw.trim();
    if (!line || line[0] === '!' || line[0] === '[' || (line[0] === '#' && !line.startsWith('##'))) return;
    if (this.cosmetic(line) || this.hosts(line)) return;
    this.network(line);
  }
  cosmetic(line) {
    const exc = line.indexOf('#@#'), idx = line.indexOf('##');
    if (exc < 0 && idx < 0) return ['#?#', '#$#', '#%#', '#@?#', '#@$#'].some((k) => line.includes(k));
    const isEx = exc >= 0 && (idx < 0 || exc < idx), at = isEx ? exc : idx, sel = line.slice(at + (isEx ? 3 : 2)).trim();
    if (!sel || sel.startsWith('+js(') || sel.startsWith('^') || [':-abp-', ':has-text(', ':matches-', ':xpath(', ':upward(', ':remove(', ':style(', ':min-text-length(', ':watch-attr(', ':others(', ':if(', ':contains('].some((k) => sel.includes(k))) { this.skipped++; return true; }
    const hosts = line.slice(0, at).split(',').map((h) => h.trim().toLowerCase()).filter(Boolean), inc = hosts.filter((h) => h[0] !== '~');
    if (isEx) { inc.forEach((h) => { if (!this.siteEx.has(h)) this.siteEx.set(h, new Set()); this.siteEx.get(h).add(sel); }); return true; }
    if (!inc.length) { if (!hosts.length) this.generic.add(sel); else this.skipped++; } else inc.forEach((h) => push(this.site, h, sel));
    return true;
  }
  hosts(line) {
    const p = line.split('#')[0].trim().split(/\s+/); let d;
    if (p.length >= 2 && ['0.0.0.0', '127.0.0.1', '::', '::1'].includes(p[0])) d = p[1]; else if (p.length === 1 && BARE.test(p[0])) d = p[0]; else return false;
    d = d.toLowerCase(); if (!LOCAL.has(d) && d.includes('.')) this.blocked.add(d); return true;
  }
  network(line) {
    const allow = line.startsWith('@@'); if (allow) line = line.slice(2);
    let third = null; const inc = new Set(), exc = new Set();
    const dollar = line[0] === '/' && line.lastIndexOf('/') > 0 ? line.indexOf('$', line.lastIndexOf('/')) : line.lastIndexOf('$');
    if (dollar >= 0) {
      const opts = line.slice(dollar + 1).split(','); line = line.slice(0, dollar); let typed = false, non = false;
      for (const raw of opts) {
        const opt = raw.trim().toLowerCase(), name = opt.replace(/^~/, '').split('=')[0];
        if (opt === 'third-party' || opt === '3p') third = true;
        else if (opt === '~third-party' || opt === 'first-party' || opt === '1p') third = false;
        else if (name === 'domain' || name === 'from') opt.slice(opt.indexOf('=') + 1).split('|').forEach((d) => { if (d[0] === '~') exc.add(d.slice(1)); else if (d) inc.add(d); });
        else if (UNSUPPORTED.has(name)) { this.skipped++; return; } else if (PAGE_TYPES.has(name)) typed = true; else if (RES_TYPES.has(name)) typed = non = true; else if (!IGNORED.has(name)) { this.skipped++; return; }
      }
      if (typed && !non && !allow) { this.skipped++; return; }
      if (allow && typed && !non) { const d = domainOnly(line); if (d) this.allowed.add(d); else this.skipped++; return; }
    }
    if (['', '*', '|', '||'].includes(line)) { this.skipped++; return; }
    const d = domainOnly(line);
    if (d && third === null && !inc.size && !exc.size) { (allow ? this.allowed : this.blocked).add(d); return; }
    const re = toRegex(line); if (!re) { this.skipped++; return; }
    const tokens = literalTokens(line); tokens.forEach((t) => this.freq.set(t, (this.freq.get(t) || 0) + 1));
    this.pending.push({ rule: { re, third, inc, exc }, tokens, allow });
  }
  build() {
    for (const p of this.pending) {
      let tk = null; for (const t of p.tokens) if (tk === null || (this.freq.get(t) || 0) < (this.freq.get(tk) || 0)) tk = t;
      if (tk === null) (p.allow ? this.au : this.bu).push(p.rule); else push(p.allow ? this.ai : this.bi, tk, p.rule);
    }
    this.pending = [];
    const keyed = new Map(), lowly = [];
    for (const s of this.generic) { const k = KEYED.exec(s); k ? push(keyed, k[0], s) : lowly.push(s); }
    return new FilterEngine(this, keyed, lowly);
  }
}
const matches = (r, url, page, tp) => {
  if (r.third !== null && r.third !== tp) return false;
  if (r.inc.size || r.exc.size) { if (page == null) return false; const s = Hosts.suffixes(page); if (s.some((h) => r.exc.has(h))) return false; if (r.inc.size && !s.some((h) => r.inc.has(h))) return false; }
  return r.re.test(url);
};
const any = (url, page, tp, index, un) => { for (const m of url.matchAll(TOKEN)) for (const r of index.get(m[0]) || []) if (matches(r, url, page, tp)) return true; return un.some((r) => matches(r, url, page, tp)); };
export class FilterEngine {
  constructor(b, keyed, lowly) { this.b = b; this.keyed = keyed; this.genericLowly = lowly; this.genericSelectors = [...b.generic]; let n = b.blocked.size + b.bu.length; b.bi.forEach((l) => { n += l.length; }); this.networkRuleCount = n; }
  shouldBlock(url, page) {
    const u = url.toLowerCase(), host = urlHost(u); if (!host) return false;
    const tp = Hosts.isThirdParty(host, page), sfx = Hosts.suffixes(host), b = this.b;
    if (sfx.some((h) => b.allowed.has(h))) return false;
    if (!sfx.some((h) => b.blocked.has(h)) && !any(u, page, tp, b.bi, b.bu)) return false;
    return !any(u, page, tp, b.ai, b.au);
  }
  genericSelectorsExcept(host) { const s = new Set(); Hosts.suffixes(host).forEach((h) => (this.b.siteEx.get(h) || []).forEach((x) => s.add(x))); return s; }
  siteSelectorsFor(host) { const ex = this.genericSelectorsExcept(host), o = new Set(); Hosts.suffixes(host.replace(/^www\./, '')).forEach((h) => (this.b.site.get(h) || []).forEach((x) => ex.has(x) || o.add(x))); return [...o]; }
  genericFor(keys) { return keys.flatMap((k) => this.keyed.get(k) || []); }
}
export const hideCss = (sels) => sels.map((s) => s + '{display:none!important}\n').join('');
