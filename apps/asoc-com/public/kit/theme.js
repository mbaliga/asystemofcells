/* One theme for the whole site. Load it in <head>, after the stylesheets:  <script src="../kit/theme.js"></script>
   A theme is the house colour file Fotoz and Runout read (version 1, eight colours for light, eight for dark).
   It never repaints a page from scratch. Every colour in the page's own CSS keeps its lightness and trades its hue, so each page keeps
   its shape and stays as readable as it was designed. Whether a page is light or dark stays with the page, and on the home page with the sun.
   Other pages can call:  siteTheme.pick('pond' | theme, { from: 'Clackpad' }),  siteTheme.offer(theme, 'Color the whole site denim?'),
   siteTheme.clear(),  siteTheme.tint('#hex'),  siteTheme.open(),  and listen for the 'sitetheme' event on document. */
(function () {
  if (window.siteTheme) return;
  var D = document, H = D.documentElement, me = D.currentScript, KEY = 'asoc-theme', SEEN = 'asoc-theme-told';
  var K8 = ['primary', 'secondary', 'tertiary', 'background', 'surface', 'surfaceVariant', 'onBackground', 'onSurface'];
  var set = function (l, d) { var o = { light: {}, dark: {} }; K8.forEach(function (k, i) { o.light[k] = '#' + l.split(' ')[i]; o.dark[k] = '#' + d.split(' ')[i]; }); return o; };
  // the four from the theme maker on asystemofcells.dev, so a name means the same colours everywhere
  var PRESETS = [
    { id: 'pond', name: 'Pond', colors: set('2F6B4F 4F7A8C 8A6D1F F5F8F4 FFFFFF E6EDE6 16201B 16201B', '8FD9B0 8FC1D6 E3C36B 0A1210 111C18 1C2A25 E6F2EB E6F2EB') },
    { id: 'radium', name: 'Radium', colors: set('5B45D6 4D7A12 006E8C FFFFFF F7F6FB ECEAF5 141318 141318', '8E7BFF CCEC75 3ED4FF 07070A 111116 1E1E26 F1EFF6 F1EFF6') },
    { id: 'clay', name: 'Clay', colors: set('A8472A 7C5B2E 3F6B66 FBF6F0 FFFFFF F0E6DB 271B14 271B14', 'FFA27F E0BE8A 93CDC5 15100D 1E1713 2C221C F6EAE0 F6EAE0') },
    { id: 'ink', name: 'Ink', colors: set('1F1F24 55555F 7A5C00 FFFFFF FAFAFA EDEDEF 0D0D10 0D0D10', 'FFFFFF B9B9C4 F2CC5C 000000 0C0C0E 1A1A1E F2F2F4 F2F2F4') }];

  /* ---------- colour: OKLab in and out ---------- */
  var lin = function (v) { return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, gam = function (v) { return v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; };
  function lch(r, g, b) {
    r = lin(r / 255); g = lin(g / 255); b = lin(b / 255);
    var l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    var A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
  }
  function raw(L, C, h) {
    var A = C * Math.cos(h), B = C * Math.sin(h), l = Math.pow(L + .3963377774 * A + .2158037573 * B, 3), m = Math.pow(L - .1055613458 * A - .0638541728 * B, 3), s = Math.pow(L - .0894841775 * A - 1.291485548 * B, 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  }
  var lum = function (q) { return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]; };
  // hue and strength as asked, brightness exactly as it was: contrast on the page does not move
  function make(Y, L, C, h) {
    for (var c = C, n = 0; n < 24; n++, c *= .88) {
      var a = 0, b = 1.02, q; for (var i = 0; i < 18; i++) { var m = (a + b) / 2; q = raw(m, c, h); if (lum(q) < Y) a = m; else b = m; }
      if (Math.min(q[0], q[1], q[2]) > -.0015 && Math.max(q[0], q[1], q[2]) < 1.0015) break; if (n === 23) q = [Y, Y, Y];
    }
    return q.map(function (v) { return Math.round(255 * gam(Math.min(1, Math.max(0, v)))); });
  }
  var hex2 = function (h) { h = h.slice(1); if (h.length < 5) h = h.replace(/./g, '$&$&'); return [0, 2, 4, 6].map(function (i) { return h.length > i ? parseInt(h.substr(i, 2), 16) : 255; }); };
  var hx = function (q) { return '#' + q.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); };

  /* ---------- a theme as hues to hand out ---------- */
  var T = null, P = null, ref = 0, memo = {};
  function plan(t) {
    var of = function (m, k) { var c = hex2(t.colors[m][k]); return lch(c[0], c[1], c[2]); };
    return ['light', 'dark'].map(function (m) { return { p: of(m, 'primary'), s: of(m, 'secondary'), t: of(m, 'tertiary'), g: of(m, 'background'), v: of(m, 'surfaceVariant') }; });
  }
  function shift(r, g, b) {
    var k = r << 16 | g << 8 | b; if (memo[k]) return memo[k]; var c = lch(r, g, b), Y = lum([lin(r / 255), lin(g / 255), lin(b / 255)]), side = c[0] > .55 ? P[0] : P[1], out;
    var ink = c[0] < .36 && c[1] < .13, paper = c[0] > .93 && c[1] < .07;
    if (c[1] < .045 || ink || paper) { // paper, ink and the grays between take the theme's own tint
      var lead = side.v[1] > .004 ? side.v[2] : side.p[2], keep = side.p[1] < .03 ? 0 : Math.max(side.v[1], .009), mid = 1 - Math.abs(c[0] - .5) * 1.1;
      out = c[0] > .995 || c[0] < .02 ? [r, g, b] : make(Y, c[0], side.p[1] < .03 ? 0 : Math.max(keep + mid * .012, Math.min(c[1], ink ? .05 : .03) * .8), lead);
    } else {
      var d = Math.abs(Math.atan2(Math.sin(c[2] - ref), Math.cos(c[2] - ref))), to = d < .8 ? side.p : d < 1.9 ? side.s : side.t;
      if (side.p[1] < .03) to = d < 1.9 ? [0, 0, 0] : side.t; // an ink theme stays ink
      out = make(Y, c[0], to[1] < .03 ? to[1] : Math.min(.24, c[1] * (.45 + .55 * Math.min(1.5, to[1] / .11))), to[2]);
    }
    return memo[k] = out;
  }
  var RX = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)/gi;
  function one(s) {
    if (s[0] === '#') { if ([4, 5, 7, 9].indexOf(s.length) < 0) return s; var q = hex2(s), o = hx(shift(q[0], q[1], q[2])); return s.length === 9 || s.length === 5 ? o + hx([q[3]]).slice(1) : o; }
    var n = s.match(/[\d.]+%?/g); if (!n || n.length < 3 || /%/.test(n[0] + n[1] + n[2])) return s; var w = shift(+n[0] | 0, +n[1] | 0, +n[2] | 0); return 'rgb(' + w.join(' ') + (n[3] ? ' / ' + n[3] : '') + ')';
  }
  // a colour that means something (an error, a warning) keeps its own hue: name its variable --warn, --err, --bad, --danger, --alert or --keep-…, or its class .warn, .err, .bad, .danger or .alert
  var KEEPV = /^--(warn|err|bad|danger|alert|keep)(ing|or|c)?(-|$)/, KEEPS = /\.(warn|err|bad|danger|alert)(ing|or)?(?![\w-])/;
  var KEEPT = /--(?:warn|err|bad|danger|alert|keep)(?:ing|or|c)?(?:-[\w-]*)?\s*:[^;]*|#[0-9a-f]{3,8}\b|rgba?\([^()]*\)/gi;
  function tintCss(t) { // rule by rule, so a long file stays quick
    return !T ? t : t.split('}').map(function (r) { var i = r.lastIndexOf('{'); if (i < 0 || KEEPS.test(r.slice(r.lastIndexOf('{', i - 1) + 1, i))) return r; return r.slice(0, i + 1) + r.slice(i + 1).replace(KEEPT, function (m) { return m[0] === '-' ? m : one(m); }); }).join('}');
  }
  function tint(v) { return !T || typeof v !== 'string' ? v : v.replace(RX, one); }

  /* ---------- the page's own stylesheets ---------- */
  var MODE = window.SITE_THEME_MODE || H.getAttribute('data-theme-bits') || 'all'; // all | canvas | accent | none
  var rows = null, extra = [];
  function sheetRows() {
    var out = []; var walk = function (rules) { for (var i = 0; i < rules.length; i++) { var r = rules[i]; if (r.type === 5) continue; if (r.style && !KEEPS.test(r.selectorText || '')) grab(r.style, out); if (r.cssRules && r.cssRules.length) walk(r.cssRules); } };
    for (var i = 0; i < D.styleSheets.length; i++) { var s = D.styleSheets[i]; if (s.ownerNode && s.ownerNode.hasAttribute && s.ownerNode.hasAttribute('data-theme-ui')) continue; try { walk(s.cssRules); } catch (e) { late(s); } }
    return out;
  }
  function grab(st, out) { for (var j = 0; j < st.length; j++) { var p = st[j], v = st.getPropertyValue(p); if (!KEEPV.test(p) && v && v.indexOf('data:') < 0 && /#[0-9a-f]{3}|rgb/i.test(v)) out.push([st, p, v, st.getPropertyPriority(p)]); } }
  // where a browser won't let a page read its own linked styles, read the file and carry a recoloured copy
  function late(s) { var u = s.href; if (!u || s.__late || new URL(u).origin !== new URL(D.baseURI).origin && location.origin !== 'null') return; s.__late = 1; fetch(u).then(function (r) { return r.text(); }).then(function (t) { t = t.replace(/url\((['"]?)(?!data:|https?:|#)([^)'"]+)\1\)/g, function (_, q, p) { return 'url("' + new URL(p, u).href + '")'; }).replace(/@font-face\s*\{[^}]*\}/g, ''); var el = D.createElement('style'); el.setAttribute('data-theme-ui', ''); s.ownerNode.after(el); extra.push([el, t]); paint(); }).catch(function () {}); }
  // the page's own lead colour: its ground if that has a colour, else its accent
  function base() { var h = null, seek = function (rx) { return rows.some(function (q) { if (!rx.test(q[1])) return 0; var m = q[2].match(/#[0-9a-f]{3,8}/i); if (!m) return 0; var c = hex2(m[0]); c = lch(c[0], c[1], c[2]); if (c[1] < .05 || c[0] < .36) return 0; h = c[2]; return 1; }); }; if (!rows.length) return h; var first = rows.filter(function (q) { return q[1] === '--g'; })[0], keep = rows; if (first) { rows = [first]; seek(/^--g$/); rows = keep; } if (h === null) seek(/^--(a|vio|pri|accent|acc|vi)$/); return h; }
  function paint() {
    if (MODE === 'none') return; if (!rows) { if (!T) return; rows = sheetRows(); var h = base(); ref = h === null ? 1.2 : h; memo = {}; } else if (T && D.readyState !== 'complete') rows = rows.concat(sheetRows().filter(function (q) { return !rows.some(function (w) { return w[0] === q[0]; }); }));
    rows.forEach(function (q) { if (MODE === 'accent' && !/^--(a|on-a)$/.test(q[1])) return; rawSet(q[0], q[1], T ? tint(q[2]) : q[2], q[3]); });
    extra.forEach(function (q) { q[0].textContent = !T ? '' : MODE === 'accent' ? (q[1].match(/:root\{[^}]*\}/g) || []).join('').replace(/(--(?!a\b|on-a\b)[\w-]+|color-scheme)\s*:[^;}]*;?/g, '').replace(RX, one) : tintCss(q[1]); });
  }
  // colours a page's script draws with, on canvas or by setting a variable, go the same way
  var hooked = 0;
  function hook() {
    if (hooked || !T || MODE === 'none' || MODE === 'accent') return; hooked = 1; var seen = new Map(), fast = function (v) { if (!T || typeof v !== 'string') return v; var o = seen.get(v); if (o === undefined) { if (seen.size > 4000) seen.clear(); o = tint(v); seen.set(v, o); } return o; };
    api._flush = function () { seen.clear(); }; var sp = CSSStyleDeclaration.prototype.setProperty;
    CSSStyleDeclaration.prototype.setProperty = function (p, v, i) { return sp.call(this, p, T && !this.__raw && p.slice(0, 2) === '--' && !KEEPV.test(p) && /^#|^rgb/.test(v) ? fast(String(v)) : v, i || ''); }; rawSet = function (st, p, v, i) { sp.call(st, p, v, i || ''); };
    if (MODE !== 'canvas' || !window.CanvasRenderingContext2D) return; var C = CanvasRenderingContext2D.prototype;
    ['fillStyle', 'strokeStyle', 'shadowColor'].forEach(function (k) { var d = Object.getOwnPropertyDescriptor(C, k); if (!d || !d.set) return; Object.defineProperty(C, k, { configurable: true, enumerable: true, get: d.get, set: function (v) { d.set.call(this, fast(v)); } }); });
    var ac = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (o, c) { return ac.call(this, o, fast(c)); };
  }
  var rawSet = function (st, p, v, i) { st.setProperty(p, v, i || ''); };

  /* ---------- keeping it: this browser only, nothing is sent ---------- */
  function ok(t) { return t && t.colors && ['light', 'dark'].every(function (m) { return t.colors[m] && K8.every(function (k) { return /^#[0-9a-f]{6}$/i.test(t.colors[m][k]); }); }); }
  function read() { var s = null; try { s = localStorage.getItem(KEY); } catch (e) {} if (!s && window.name.indexOf(KEY + '=') === 0) s = window.name.slice(KEY.length + 1); if (!s) return null; try { var t = JSON.parse(s); return ok(t) ? t : null; } catch (e) { return null; } }
  function write(t) { var s = t ? JSON.stringify(t) : ''; try { if (s) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY); } catch (e) {} if (!window.name || window.name.indexOf(KEY + '=') === 0) window.name = s ? KEY + '=' + s : ''; }
  function flag(v) { try { if (v === undefined) return +sessionStorage.getItem(SEEN) || 0; sessionStorage.setItem(SEEN, v); } catch (e) { return 9; } }

  /** eight colours for light and eight for dark from one colour (and how strong the tint of the paper is) */
  function derive(color, name, wash) {
    var c = hex2(color), q = lch(c[0], c[1], c[2]), h = q[2], C = q[1] < .02 ? 0 : Math.max(.07, Math.min(.2, q[1])), w = C ? (wash === undefined ? .012 : wash) : 0;
    var y = function (L) { return lum(raw(L, 0, 0)); }, m = function (L, k, a) { return hx(make(y(L), L, k, a === undefined ? h : a)); };
    return { version: 1, name: name || 'Your own', from: color, colors: {
      light: { primary: m(.47, C), secondary: m(.5, C * .5, h + .9), tertiary: m(.5, C * .8, h + 2.5), background: m(.977, w * .5), surface: '#FFFFFF', surfaceVariant: m(.935, w), onBackground: m(.23, w * 1.2), onSurface: m(.23, w * 1.2) },
      dark: { primary: m(.8, Math.min(C, .16)), secondary: m(.78, C * .45, h + .9), tertiary: m(.83, C * .75, h + 2.5), background: m(.15, w), surface: m(.19, w * 1.1), surfaceVariant: m(.27, w * 1.4), onBackground: m(.95, w * .7), onSurface: m(.95, w * .7) } } };
  }
  function get(t) { if (typeof t === 'string') t = PRESETS.filter(function (p) { return p.id === t; })[0]; return ok(t) ? { version: 1, id: t.id, name: String(t.name || 'Your own').slice(0, 40), from: t.from, colors: t.colors } : null; }
  function use(t, quiet) { T = t; P = t && plan(t); memo = {}; if (api._flush) api._flush(); hook(); paint(); H.setAttribute('data-site-theme', t ? t.id || 'own' : ''); if (!t) H.removeAttribute('data-site-theme'); tell(); ui.sync(); if (!quiet) { try { dispatchEvent(new Event('resize')); } catch (e) {} } D.dispatchEvent(new CustomEvent('sitetheme', { detail: t })); }
  function tell(w) { var m = { set: { siteTheme: T } }, f = D.querySelectorAll('iframe'); for (var i = 0; i < f.length; i++) if (!w || f[i].contentWindow === w) try { f[i].contentWindow.postMessage(m, '*'); } catch (e) {} }
  addEventListener('message', function (e) { if (e.data && e.data.ready && T) tell(e.source); });
  addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) use(read()); });

  var ui = { sync: function () {} }, api = window.siteTheme = {
    _css: tintCss,     presets: PRESETS, tint: tint, derive: derive, get current() { return T; },
    pick: function (t, o) { var was = T, n = get(t); if (!n) return; o = o || {}; write(n); use(n); if (flag() < 3) flag(2); if (o.silent) return; ui.say(o.from ? n.name + ' from ' + o.from + ' now colors the whole site.' : n.name + ' now colors the whole site.', 'Change it any time from the cell at the top.', [['Tweak it', ui.open], ['Undo', function () { write(was); use(was); }]]); },
    offer: function (t, line) { ui.say(line, 'You can change it any time from the cell at the top.', [['Yes, do it', function () { api.pick(t); }], ['No, thanks', null]]); },
    clear: function () { write(null); use(null); }, open: function () { ui.open(); }
  };

  /* ---------- in an app's frame: listen to the page, show nothing ---------- */
  if (window.SITE_THEME_FRAME) { api.use = function (t) { use(ok(t) ? t : null); }; return; }

  T = read(); if (T) { P = plan(T); hook(); paint(); H.setAttribute('data-site-theme', T.id || 'own'); }

  /* ---------- the cell in the bar, its sheet, and the note at the foot ---------- */
  var CELL = 'M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49Z', NUC = 'M24 27a8.4 8.4 0 1 0 16.8 0a8.4 8.4 0 1 0 -16.8 0Z';
  var cell = function (t) { return '<svg viewBox="0 0 60 56" aria-hidden="true">' + (t ? '<path d="' + CELL + '" fill="' + t.colors.dark.surfaceVariant + '"/><path d="' + CELL + '" fill="' + t.colors.light.background + '" style="clip-path:polygon(0 0,100% 0,0 100%)"/><path d="' + NUC + '" fill="' + t.colors.dark.primary + '"/><path d="' + NUC + '" fill="' + t.colors.light.primary + '" style="clip-path:polygon(0 0,100% 0,0 100%)"/><path d="' + CELL + '" fill="none" stroke="#8886" stroke-width="1.5"/>' : '<path d="' + CELL + '" fill="none" stroke="currentColor" stroke-width="4"/><path d="' + NUC + '" fill="currentColor"/>') + '</svg>'; };
  var css = '.th-b{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:50%;background:color-mix(in srgb,var(--bg,var(--g,#8880)) 62%,transparent);color:var(--bk,var(--k,var(--ink)));border:0;padding:0;cursor:pointer}.th-b svg{width:25px;height:24px}' +
    '#pbar .th-b,#top .th-b{width:50px;height:50px;border-radius:50%;order:9;margin-left:8px;color:var(--ink)}' +
    '.th-s,.th-n{font:400 16px/1.4 var(--text,var(--sans,system-ui)),system-ui,sans-serif;letter-spacing:0;color:#ECE8E4;background:#121215;box-shadow:0 20px 60px -10px rgb(0 0 0/.5),0 0 0 1px rgb(255 255 255/.09)}' +
    '.th-s{position:fixed;inset:auto 12px 12px auto;top:66px;bottom:auto;width:min(372px,calc(100vw - 24px));max-height:calc(100dvh - 80px);overflow:auto;margin:0;padding:22px 22px 14px;border:0;border-radius:26px;z-index:90}.th-s::backdrop{background:transparent}' +
    '.th-s h2{all:unset;display:block;font:600 21px/1.2 inherit;font-size:21px;font-weight:600}.th-s p{margin:6px 0 0;color:#B9B4B0;font-size:15px;max-width:none}.th-s button,.th-n button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}' +
    '.th-l{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:18px -8px 0}.th-l button{display:grid;justify-items:center;gap:7px;padding:9px 0 8px;border-radius:16px;font-size:15px;min-height:44px}.th-l svg{width:52px;height:49px;transition:transform .25s cubic-bezier(.2,.8,.2,1)}.th-l button:hover svg{transform:scale(1.06)}.th-l [aria-checked=true]{font-weight:600}.th-l [aria-checked=true] span{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}' +
    '.th-h{display:block;margin-top:18px;font-size:15px}.th-h input{display:block;width:100%;height:44px;margin:4px 0 0;appearance:none;-webkit-appearance:none;background:none;cursor:pointer}.th-h input::-webkit-slider-runnable-track{height:18px;border-radius:9px;background:var(--rb)}.th-h input::-moz-range-track{height:18px;border-radius:9px;background:var(--rb)}.th-h input::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-6px;border-radius:50%;background:var(--now,#ECE8E4);border:3px solid #fff;box-shadow:0 1px 6px rgb(0 0 0/.5)}.th-h input::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:var(--now,#ECE8E4);border:3px solid #fff}' +
    '.th-f{display:flex;justify-content:space-between;gap:16px;margin-top:8px}.th-f button{min-height:44px;font-size:15px;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px;color:#D6D1CC}.th-f button[hidden]{display:none}' +
    '.th-n{position:fixed;z-index:95;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));translate:-50% 0;width:min(440px,calc(100vw - 24px));padding:16px 18px 6px 18px;border-radius:24px;display:grid;grid-template-columns:auto 1fr;gap:2px 14px;align-items:start;animation:thn .35s cubic-bezier(.2,.8,.2,1)}.th-n svg{width:38px;height:36px;margin-top:3px}.th-n b{display:block;font-weight:600}.th-n p{margin:0;color:#B9B4B0;font-size:15px}.th-n b{color:#ECE8E4;font-size:16px}.th-n div{grid-column:2;display:flex;gap:24px}.th-n div button{min-height:46px;font-weight:600;font-size:16px}.th-n div button+button{font-weight:400;color:#B9B4B0}@keyframes thn{from{opacity:0;transform:translateY(18px)}}' +
    '.th-s :focus-visible,.th-n :focus-visible,.th-b:focus-visible{outline:2px solid #A99BFF;outline-offset:3px}@media(prefers-reduced-motion:reduce){.th-n{animation:none}.th-l svg{transition:none}}' +
    '.bar .home{min-width:0}.bar .home span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:520px){.bar{gap:8px}}@media(max-width:560px){.th-s{inset:auto 8px 8px;top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto}}';
  function build() {
    var st = D.createElement('style'); st.setAttribute('data-theme-ui', ''); st.textContent = css; D.head.append(st);
    var b = [], put = function (at, before) { if (!at) return; var x = D.createElement('button'); x.type = 'button'; x.className = 'th-b'; x.setAttribute('aria-label', 'Colors for the whole site'); x.addEventListener('click', function () { ui.open(x); }); at.insertBefore(x, before || null); b.push(x); };
    var bar = D.querySelector('header.bar'); if (bar) put(bar, bar.querySelector('.go')); else { put(D.getElementById('pbar'), D.getElementById('pfind')); }
    var s = D.createElement('dialog'), opened = null; s.className = 'th-s'; s.setAttribute('aria-labelledby', 'th-t');
    s.innerHTML = '<h2 id="th-t">Color the whole site</h2><p>Every app that can take a theme takes this one.</p><div class="th-l" role="radiogroup" aria-label="Themes"></div><label class="th-h">Or any color you like<input type="range" min="0" max="359" step="1" aria-label="Hue"></label><div class="th-f"><button type="button" data-x="off">Back to each app\u2019s own</button><button type="button" data-x="save">Save for Fotoz and Runout</button></div>';
    D.body.append(s); var L = s.querySelector('.th-l'), hue = s.querySelector('input'), stops = []; for (var i = 0; i <= 12; i++) stops.push(hx(make(.33, .68, .13, i * Math.PI / 6))); hue.style.setProperty('--rb', 'linear-gradient(90deg,' + stops.join(',') + ')');
    PRESETS.forEach(function (p) { var x = D.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.dataset.id = p.id; x.innerHTML = cell(p) + '<span>' + p.name + '</span>'; x.addEventListener('click', function () { api.pick(p.id, { silent: 1 }); }); L.append(x); });
    var own = function (v) { return hx(make(.33, .68, .15, v * Math.PI / 180)); };
    hue.addEventListener('input', function () { var c = own(+hue.value); rawSet(s.style, '--now', c); api.pick(derive(c), { silent: 1 }); });
    s.addEventListener('click', function (e) { if (e.target === s) { s.close(); return; } var x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'off') api.clear(); else save(x); });
    s.addEventListener('close', function () { opened && opened.focus && opened.focus({ preventScroll: true }); });
    function save(x) { var j = JSON.stringify({ version: 1, name: T.name, colors: T.colors }, null, 2), a = D.createElement('a'); try { a.href = URL.createObjectURL(new Blob([j], { type: 'application/json' })); a.download = T.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json'; a.click(); } catch (e) {} if (navigator.clipboard) navigator.clipboard.writeText(j).then(function () { x.textContent = 'Saved, and copied too'; }, function () {}); }
    ui.sync = function () { b.forEach(function (x) { x.innerHTML = cell(T); }); [].forEach.call(L.children, function (x) { x.setAttribute('aria-checked', !!T && T.id === x.dataset.id); }); s.querySelectorAll('[data-x]').forEach(function (x) { x.hidden = !T; }); s.querySelector('[data-x=save]').textContent = 'Save for Fotoz and Runout'; if (T && T.from) { var c = hex2(T.from), h = lch(c[0], c[1], c[2])[2]; hue.value = (Math.round(h * 180 / Math.PI) + 360) % 360; s.style.setProperty('--now', T.from); } else s.style.removeProperty('--now'); };
    ui.open = function (from) { opened = from && from.nodeType ? from : b[0]; hush(); if (!s.open) s.showModal(); };
    var note = null, timer = 0; function hush() { clearTimeout(timer); if (note) { note.remove(); note = null; } }
    ui.say = function (line, sub, acts) { hush(); note = D.createElement('div'); note.className = 'th-n'; note.setAttribute('role', 'status'); note.innerHTML = cell(T || PRESETS[1]) + '<p><b></b></p><div></div>'; note.querySelector('b').textContent = line; note.querySelector('p').append(sub); acts.forEach(function (a) { var x = D.createElement('button'); x.type = 'button'; x.textContent = a[0]; x.addEventListener('click', function () { hush(); if (a[1]) a[1](); }); note.lastChild.append(x); }); D.body.append(note); timer = setTimeout(hush, 9000); note.addEventListener('pointerenter', function () { clearTimeout(timer); }); note.addEventListener('focusin', function () { clearTimeout(timer); }); };
    ui.sync(); if (T) { paint(); tell(); }
    // the first page you reach wearing a theme says so, once
    if (T && flag() === 2 && MODE !== 'none') { flag(3); setTimeout(function () { if (T && !s.open) ui.say('Still wearing ' + T.name + '.', 'Your color follows you around the site.', [['Tweak it', ui.open], ['This app\u2019s own colors', api.clear]]); }, 1600); }
  }
  ui.say = ui.open = function () {};
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', build); else build();
})();
