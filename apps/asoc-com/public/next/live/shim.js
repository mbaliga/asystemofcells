/* Runs before an app's own code, inside the page's frame. The app's file stays as it is.
   Keeps saved settings in memory, stops every outside request, and lets the page around the frame press the app's own buttons. */
(function () {
  var m = {}, mem = { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } };
  ['localStorage', 'sessionStorage'].forEach(function (n) { try { Object.defineProperty(window, n, { configurable: true, value: mem }); } catch (e) {} });
  if (!window.KEEP_FETCH) window.fetch = function () { return new Promise(function () {}); }; /* waits for ever: an app that retries at once would otherwise never rest */
  try { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined }); } catch (e) {}
  document.head.insertAdjacentHTML('beforeend', '<style>*{scrollbar-width:thin;scrollbar-color:#8887 transparent}</style>');
  window.tell = function (o) { try { parent.postMessage(Object.assign({ live: window.LIVE }, o), '*'); } catch (e) {} };
  addEventListener('message', function (e) { if (e.source === parent && e.data && e.data.set && window.onset) window.onset(e.data.set); });
  addEventListener('load', function () { setTimeout(function () { window.tell({ ready: 1 }); }, 60); });
})();
