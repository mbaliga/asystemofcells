// The Convert page. Everything is worked out here, on the phone: the package asks for no network permission.
(function () {
  'use strict';
  var C = window.ConvertCore, $ = function (id) { return document.getElementById(id); };
  var ZONES = [['Asia/Kolkata', 'India'], ['Etc/UTC', 'UTC'], ['Europe/London', 'London'], ['Europe/Lisbon', 'Lisbon'], ['Europe/Paris', 'Paris, Madrid, Rome'], ['Europe/Berlin', 'Berlin, Amsterdam'], ['Europe/Athens', 'Athens'], ['Europe/Kyiv', 'Kyiv'], ['Europe/Istanbul', 'Istanbul'], ['Europe/Moscow', 'Moscow'],
    ['Africa/Lagos', 'Lagos'], ['Africa/Cairo', 'Cairo'], ['Africa/Johannesburg', 'Johannesburg'], ['Africa/Nairobi', 'Nairobi'],
    ['Asia/Riyadh', 'Riyadh'], ['Asia/Tehran', 'Tehran'], ['Asia/Dubai', 'Dubai'], ['Asia/Karachi', 'Karachi'], ['Asia/Colombo', 'Colombo'], ['Asia/Kathmandu', 'Kathmandu'], ['Asia/Dhaka', 'Dhaka'], ['Asia/Bangkok', 'Bangkok, Hanoi'], ['Asia/Jakarta', 'Jakarta'], ['Asia/Singapore', 'Singapore, Kuala Lumpur'], ['Asia/Shanghai', 'Beijing, Shanghai'], ['Asia/Hong_Kong', 'Hong Kong'], ['Asia/Manila', 'Manila'], ['Asia/Tokyo', 'Tokyo'], ['Asia/Seoul', 'Seoul'],
    ['Australia/Perth', 'Perth'], ['Australia/Adelaide', 'Adelaide'], ['Australia/Brisbane', 'Brisbane'], ['Australia/Sydney', 'Sydney, Melbourne'], ['Pacific/Auckland', 'Auckland'], ['Pacific/Honolulu', 'Honolulu'],
    ['America/Anchorage', 'Anchorage'], ['America/Los_Angeles', 'Los Angeles, San Francisco'], ['America/Denver', 'Denver'], ['America/Phoenix', 'Phoenix'], ['America/Chicago', 'Chicago'], ['America/Mexico_City', 'Mexico City'], ['America/New_York', 'New York, Toronto'], ['America/Halifax', 'Halifax'], ['America/St_Johns', "St John's"], ['America/Bogota', 'Bogotá, Lima'], ['America/Santiago', 'Santiago'], ['America/Sao_Paulo', 'São Paulo'], ['America/Argentina/Buenos_Aires', 'Buenos Aires']];
  var bridge = window.clackpad, here = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Etc/UTC';
  var state = { kind: 'length', units: {}, zones: ['Asia/Kolkata', 'Europe/London'] }, places = 4, saved = '', copyText = '';

  // A phone whose time zone data is old may not know a renamed zone; leave those out rather than fail.
  function same(z) { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch (e) { return ''; } }
  var zones = ZONES.filter(function (z) { return same(z[0]); });
  // Phones may report an old name for a zone (Asia/Calcutta): use ours for the same place.
  zones.forEach(function (z) { if (same(z[0]) === same(here)) here = z[0]; });

  function option(sel, value, text) { var o = document.createElement('option'); o.value = value; o.textContent = text; sel.appendChild(o); }
  function pair() {
    var k = C.KINDS[state.kind], p = state.units[state.kind];
    if (!p || !k.units[p[0]] || !k.units[p[1]]) p = state.units[state.kind] = [k.from, k.to];
    return p;
  }
  function say(t) { $('note').textContent = t; }

  // Remember the kind and the units, never the numbers.
  function remember() {
    if (!bridge) return;
    var text = JSON.stringify({ k: state.kind, u: state.units, z: state.zones });
    if (text !== saved && text.length <= 500) { saved = text; bridge.setConfig('memory', text).catch(function () {}); }
  }

  function copy(text, button) {
    if (!bridge) return;
    bridge.clipboard.write(text).then(function (ok) {
      if (!ok) throw new Error('not copied');
      say('Copied ' + text + '. Go back and paste it.');
      if (button === $('answer')) { $('hint').textContent = 'Copied'; setTimeout(function () { $('hint').textContent = 'Tap to copy'; }, 1600); }
    }).catch(function () { say('That did not copy. Press and hold the answer to select it instead.'); });
  }

  function row(label, text, copied) {
    var li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'), v = document.createElement('b');
    b.type = 'button'; s.textContent = label; v.textContent = text; b.append(s, v);
    b.addEventListener('click', function () { copy(copied || text, b); });
    li.appendChild(b); $('more').appendChild(li);
  }

  function show(text) { copyText = text; $('value').textContent = text || '–'; $('answer').disabled = !text; $('hint').textContent = text ? 'Tap to copy' : ''; }

  function drawUnits() {
    var kind = state.kind, k = C.KINDS[kind], p = pair(), n = C.parse($('amount').value);
    $('more').textContent = '';
    var bad = !$('amount').value.trim() ? 'Type an amount.' : isNaN(n) ? 'That is not a number.' : !C.possible(kind, n, p[0]) ? (kind === 'temperature' ? 'That is colder than anything can be.' : kind === 'shoes' ? 'No shoe is that size.' : 'Use a number above zero.') : '';
    $('moreTitle').hidden = !!bad;
    if (bad) { show(''); say(bad); return; }
    var out = function (u) { var v = C.format(C.convert(kind, n, p[0], u), places, kind, u); return kind === 'shoes' && u !== 'cm' ? k.units[u][1] + ' ' + v : v + ' ' + k.units[u][1]; };
    show(out(p[1]));
    say(k.rough ? 'A guide only. Sizes differ between makers.' : '');
    Object.keys(k.units).forEach(function (u) { if (u !== p[0] && u !== p[1]) row(k.units[u][0], out(u)); });
  }

  function dayWord(from, to) {
    var d = Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
    return d === 0 ? '' : d === 1 ? 'the next day' : d === -1 ? 'the day before' : d > 0 ? d + ' days later' : -d + ' days earlier';
  }
  function placeName(z) { var hit = zones.filter(function (x) { return x[0] === z; })[0]; return hit ? hit[1].split(',')[0] : z.split('/').pop().replace(/_/g, ' '); }

  function drawClock() {
    var t = $('time').value, d = $('date').value, z = state.zones;
    $('more').textContent = '';
    $('moreTitle').hidden = !(t && d);
    if (!t || !d) { show(''); say('Choose a time and a date.'); return; }
    var at = C.instant(d, t, z[0]), a = C.wall(at, z[0]), b = C.wall(at, z[1]);
    var line = function (w) { var x = dayWord(a.date, w.date); return w.time + (x ? ', ' + x : ''); };
    show(line(b));
    // Clocks that jump forward skip some times. Say which time was used.
    if (a.time !== t) say('The clocks change then, so ' + t + ' does not happen. This uses ' + a.time + '.');
    else {
      var gap = C.offsetAt(z[1], at) - C.offsetAt(z[0], at), h = Math.floor(Math.abs(gap) / 60), m = Math.abs(gap) % 60;
      say(gap === 0 ? 'Both places show the same time.' : placeName(z[1]) + ' is ' + [h ? h + ' h' : '', m ? m + ' min' : ''].filter(Boolean).join(' ') + (gap > 0 ? ' ahead of ' : ' behind ') + placeName(z[0]) + ' on this date.');
    }
    ['Asia/Kolkata', 'Etc/UTC', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'].filter(function (x) { return same(x) && z.indexOf(x) < 0; })
      .forEach(function (x) { row(placeName(x), line(C.wall(at, x))); });
  }

  function draw() { if (state.kind === 'time') drawClock(); else drawUnits(); }

  function choose(kind) {
    state.kind = kind; $('kind').value = kind;
    var clock = kind === 'time';
    $('units').hidden = clock; $('clock').hidden = !clock;
    $('moreTitle').textContent = clock ? 'In other places' : kind === 'shoes' ? 'In other sizes' : 'In other units';
    if (clock) { $('zfrom').value = state.zones[0]; $('zto').value = state.zones[1]; }
    else {
      var p = pair(), u = C.KINDS[kind].units;
      $('from').textContent = ''; $('to').textContent = '';
      Object.keys(u).forEach(function (x) { option($('from'), x, u[x][0]); option($('to'), x, u[x][0]); });
      $('from').value = p[0]; $('to').value = p[1];
      if (kind === 'shoes' && !C.possible('shoes', C.parse($('amount').value), p[0])) $('amount').value = C.format(C.convert('shoes', 26, 'cm', p[0]), 1, 'shoes', p[0]);
    }
    draw();
  }

  Object.keys(C.KINDS).forEach(function (k) { option($('kind'), k, C.KINDS[k].name); });
  option($('kind'), 'time', 'Time zones');
  if (!zones.some(function (z) { return z[0] === here; })) zones.unshift([here, placeName(here) + ' (this phone)']);
  zones.forEach(function (z) { option($('zfrom'), z[0], z[1]); option($('zto'), z[0], z[1]); });
  state.zones = [here, here === 'Europe/London' ? 'America/New_York' : 'Europe/London'];
  var now = C.wall(Date.now(), here);
  $('time').value = now.time; $('date').value = now.date;

  $('kind').addEventListener('change', function () { choose(this.value); remember(); });
  $('amount').addEventListener('input', draw);
  $('amount').addEventListener('focus', function () { this.select(); });
  ['time', 'date'].forEach(function (id) { $(id).addEventListener('input', draw); });
  ['units', 'clock'].forEach(function (id) { $(id).addEventListener('submit', function (e) { e.preventDefault(); document.activeElement.blur(); }); });
  [['from', 0], ['to', 1]].forEach(function (x) { $(x[0]).addEventListener('change', function () { pair()[x[1]] = this.value; draw(); remember(); }); });
  [['zfrom', 0], ['zto', 1]].forEach(function (x) { $(x[0]).addEventListener('change', function () { state.zones[x[1]] = this.value; draw(); remember(); }); });
  document.querySelectorAll('.swap').forEach(function (b) {
    b.addEventListener('click', function () {
      if (state.kind === 'time') {
        // Keep the moment and change which place it is read from.
        if ($('time').value && $('date').value) { var w = C.wall(C.instant($('date').value, $('time').value, state.zones[0]), state.zones[1]); $('time').value = w.time; $('date').value = w.date; }
        state.zones.reverse();
      } else pair().reverse();
      choose(state.kind); remember();
    });
  });
  $('answer').addEventListener('click', function () { if (copyText) copy(copyText, this); });

  function start(cfg) {
    places = +cfg.places || 4;
    try {
      var m = JSON.parse(cfg.memory || '{}');
      if (m.u && typeof m.u === 'object') Object.keys(m.u).forEach(function (k) { if (C.KINDS[k] && Array.isArray(m.u[k])) state.units[k] = m.u[k].slice(0, 2); });
      if (Array.isArray(m.z) && m.z.length === 2 && m.z.every(function (z) { return zones.some(function (x) { return x[0] === z; }); })) state.zones = m.z;
      if (C.KINDS[m.k] || m.k === 'time') state.kind = m.k;
    } catch (e) { /* unreadable memory: start fresh */ }
    if (C.KINDS[cfg.start] || cfg.start === 'time') state.kind = cfg.start;
    choose(state.kind);
  }
  choose(state.kind);
  if (bridge) bridge.getConfig().then(function (c) { start(c || {}); }, function () {});
})();
