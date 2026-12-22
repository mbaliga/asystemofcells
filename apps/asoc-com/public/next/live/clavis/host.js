/* A learner part way through: so the Cosmos has light in it. The words, comics and rules are the app's own. */
(function () {
  var L = 'es fr it de nl ja ko zh ar'.split(' '), tests = {}; L.forEach(function (l, i) { tests[l] = { thr: [4.6, 4.8, 4.9, 5, 5.2, 5.4, 5.6, 5.5, 5.7][i], when: Date.now() }; });
  localStorage.setItem('clavis.v1', JSON.stringify({ v: 2, onboarded: true, view: 'cosmos', tests: tests, cosmos: { v3: true, mode: 'depth', exlens: 'off', exsets: false }, settings: { motion: !matchMedia('(prefers-reduced-motion:reduce)').matches, newPerDay: 10, sessionSize: 5, retention: .9, readings: true, monoSession: false } }));
  window.onset = function (o) {
    if (o.view) { session = null; T = null; S.view = o.view; if (o.mode) S.cosmos.mode = o.mode; save(); render(); scrollTo(0, 0); }
    if (o.read) { session = null; startSession(); }
    if (o.find) { if (S.view !== 'cosmos' || session) { session = null; S.view = 'cosmos'; S.cosmos.mode = 'depth'; render(); } var i = document.querySelector('input[type=search]'); if (i) { i.value = o.find; i.nextElementSibling.click(); } }
  };
})();
