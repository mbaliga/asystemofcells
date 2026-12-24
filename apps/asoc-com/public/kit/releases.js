/* Finds out what the visitor is holding and opens that one. Nothing is stored or sent, and every other device stays one tap away. */
(() => {
  const NAMES = { android: 'Android', 'wear-os': 'Wear OS', iphone: 'an iPhone', ipad: 'an iPad', mac: 'a Mac', windows: 'Windows', linux: 'Linux', 'ubuntu-touch': 'Ubuntu Touch', chromebook: 'a Chromebook' };
  const device = (n = navigator) => {
    const ua = n.userAgent || '', brand = (n.userAgentData && n.userAgentData.platform) || '';
    if (/Ubuntu.*(like Android|Touch|Mobile|Tablet)/i.test(ua)) return 'ubuntu-touch';
    if (/iPhone|iPod/.test(ua)) return 'iphone';
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1)) return 'ipad'; // an iPad asks for desktop pages and says it is a Mac
    if (brand === 'Chrome OS' || brand === 'Chromium OS' || /\bCrOS\b/.test(ua)) return 'chromebook';
    if (brand === 'Android' || /Android/.test(ua)) return 'android';
    if (brand === 'Windows' || /Windows/.test(ua)) return 'windows';
    if (brand === 'macOS' || /Macintosh|Mac OS X/.test(ua)) return 'mac';
    if (/Linux|X11/.test(ua) && n.maxTouchPoints > 4 && matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) return 'android'; // a phone with "desktop site" on
    if (brand === 'Linux' || /Linux|X11/.test(ua)) return 'linux';
    return '';
  };
  window.asocDevice = device;
  const root = document.querySelector('.rel'); if (!root) return;
  const show = (part, to, quiet) => {
    const next = part.querySelector('[data-pane="' + to + '"]'); if (!next) return false;
    part.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p !== next; p.classList.remove('fresh'); });
    part.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === to));
    if (!quiet) { void next.offsetWidth; next.classList.add('fresh'); }
    return true;
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick],[data-to]'); if (!b) return;
    const part = b.closest('.part'), to = b.dataset.pick || b.dataset.to;
    show(part, to); if (b.dataset.to) { const t = part.querySelector('[data-pick="' + to + '"]'); if (t) t.focus({ preventScroll: true }); }
  });
  const it = device(), part = root.querySelector('.plats') && root.querySelector('.plats').closest('.part');
  if (part && it) {
    const has = (id) => part.querySelector('[data-pick="' + id + '"]'), at = has(it) ? it : it === 'chromebook' && has('android') ? 'android' : it === 'ipad' && has('iphone') ? 'iphone' : 'else';
    if (show(part, at, true)) { part.querySelector('.guess').textContent = 'You seem to be on ' + NAMES[it] + '.'; const y = has(at); if (y) y.dataset.here = ''; }
  }
})();
