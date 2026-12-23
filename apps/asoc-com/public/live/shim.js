/* Runs before an app's own code, inside the page's frame. The app's file stays as it is.
   Keeps saved settings in memory, stops every outside request, and lets the page around the frame press the app's own buttons. */
(function () {
  var m = {}, mem = { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } };
  ['localStorage', 'sessionStorage'].forEach(function (n) { try { Object.defineProperty(window, n, { configurable: true, value: mem }); } catch (e) {} });
  if (!window.KEEP_FETCH) window.fetch = function () { return new Promise(function () {}); }; /* waits for ever: an app that retries at once would otherwise never rest */
  try { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined }); } catch (e) {}
  document.head.insertAdjacentHTML('beforeend', '<style>*{scrollbar-width:thin;scrollbar-color:#8887 transparent}</style>');
  window.tell = function (o) { try { parent.postMessage(Object.assign({ live: window.LIVE }, o), '*'); } catch (e) {} };
  // the theme picked for the whole site reaches the app's own colours too. Pictures, color pickers and real materials keep theirs.
  var bits = { fylz: 'all', fotoz: 'all', brwzr: 'all', 'youve-got-mail': 'all', nooz: 'all', alloy: 'all', orrery: 'all', assay: 'all', ping: 'all', asom: 'canvas' }[window.LIVE], worn = null;
  function wear(t) { worn = t; if (!bits) return; if (window.siteTheme) { window.siteTheme.use(t); return; } if (!t) return; window.SITE_THEME_FRAME = 1; window.SITE_THEME_MODE = bits; var s = document.createElement('script'); s.src = '../../kit/theme.js'; s.onload = function () { window.siteTheme.use(worn); }; document.head.appendChild(s); }
  addEventListener('message', function (e) { if (e.source !== parent || !e.data || !e.data.set) return; if (e.data.set.siteTheme !== undefined) wear(e.data.set.siteTheme); else if (window.onset) window.onset(e.data.set); });
  addEventListener('load', function () { setTimeout(function () { window.tell({ ready: 1 }); }, 60); });
})();
