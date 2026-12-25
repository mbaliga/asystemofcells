// The arithmetic behind Convert. No page code here, so it can be tested on its own.
(function (root) {
  'use strict';
  // Every linear unit is [name, symbol, how many base units it holds]. The factors are the exact legal definitions.
  var KINDS = {
    length: { name: 'Length', from: 'in', to: 'cm', units: {
      mm: ['Millimetres', 'mm', 0.001], cm: ['Centimetres', 'cm', 0.01], m: ['Metres', 'm', 1], km: ['Kilometres', 'km', 1000],
      in: ['Inches', 'in', 0.0254], ft: ['Feet', 'ft', 0.3048], yd: ['Yards', 'yd', 0.9144], mi: ['Miles', 'mi', 1609.344], nmi: ['Nautical miles', 'nmi', 1852] } },
    weight: { name: 'Weight', from: 'lb', to: 'kg', units: {
      g: ['Grams', 'g', 0.001], kg: ['Kilograms', 'kg', 1], t: ['Tonnes', 't', 1000],
      oz: ['Ounces', 'oz', 0.028349523125], lb: ['Pounds', 'lb', 0.45359237], st: ['Stone', 'st', 6.35029318], tola: ['Tola', 'tola', 0.0116638038] } },
    temperature: { name: 'Temperature', from: 'f', to: 'c', units: { c: ['Celsius', '°C'], f: ['Fahrenheit', '°F'], k: ['Kelvin', 'K'] } },
    volume: { name: 'Volume', from: 'cup', to: 'ml', units: {
      ml: ['Millilitres', 'ml', 0.001], l: ['Litres', 'l', 1], tsp: ['Teaspoons (US)', 'tsp', 0.00492892159375], tbsp: ['Tablespoons (US)', 'tbsp', 0.01478676478125],
      cup: ['Cups (US)', 'cups', 0.2365882365], floz: ['Fluid ounces (US)', 'fl oz', 0.0295735295625], pt: ['Pints (US)', 'pt', 0.473176473], gal: ['Gallons (US)', 'gal', 3.785411784],
      ukfloz: ['Fluid ounces (UK)', 'fl oz UK', 0.0284130625], ukpt: ['Pints (UK)', 'pt UK', 0.56826125], ukgal: ['Gallons (UK)', 'gal UK', 4.54609] } },
    area: { name: 'Area', from: 'sqft', to: 'sqm', units: {
      sqm: ['Square metres', 'm²', 1], sqkm: ['Square kilometres', 'km²', 1e6], ha: ['Hectares', 'ha', 1e4],
      sqft: ['Square feet', 'ft²', 0.09290304], sqyd: ['Square yards', 'yd²', 0.83612736], acre: ['Acres', 'acres', 4046.8564224], sqmi: ['Square miles', 'mi²', 2589988.110336] } },
    speed: { name: 'Speed', from: 'mph', to: 'kmh', units: {
      kmh: ['Kilometres an hour', 'km/h', 1 / 3.6], mph: ['Miles an hour', 'mph', 0.44704], ms: ['Metres a second', 'm/s', 1], kn: ['Knots', 'kn', 1852 / 3600] } },
    data: { name: 'Data', from: 'mb', to: 'gb', units: {
      kb: ['Kilobytes', 'kB', 1e3], mb: ['Megabytes', 'MB', 1e6], gb: ['Gigabytes', 'GB', 1e9], tb: ['Terabytes', 'TB', 1e12],
      kib: ['Kibibytes', 'KiB', 1024], mib: ['Mebibytes', 'MiB', 1048576], gib: ['Gibibytes', 'GiB', 1073741824], tib: ['Tebibytes', 'TiB', 1099511627776], mbit: ['Megabits', 'Mbit', 125000] } },
    shoes: { name: 'Shoe sizes', from: 'eu', to: 'uk', rough: true, units: {
      cm: ['Foot length', 'cm'], eu: ['EU', 'EU'], uk: ['UK and India', 'UK'], usm: ["US men's", "US men's"], usw: ["US women's", "US women's"] } }
  };
  // Shoe sizes as straight lines over foot length in cm: size = slope * cm + offset.
  var SHOE = { cm: [1, 0], eu: [1.5, 2], uk: [3 / 2.54, -23], usm: [3 / 2.54, -22], usw: [3 / 2.54, -21] };

  function convert(kind, value, from, to) {
    if (kind === 'temperature') {
      var c = from === 'c' ? value : from === 'f' ? (value - 32) * 5 / 9 : value - 273.15;
      return to === 'c' ? c : to === 'f' ? c * 9 / 5 + 32 : c + 273.15;
    }
    if (kind === 'shoes') return (value - SHOE[from][1]) / SHOE[from][0] * SHOE[to][0] + SHOE[to][1];
    var u = KINDS[kind].units;
    return value * u[from][2] / u[to][2];
  }

  // Below these the answer means nothing: colder than absolute zero, or a length less than none.
  function possible(kind, value, from) {
    if (kind === 'temperature') return convert(kind, value, from, 'k') >= -1e-9;
    if (kind === 'shoes') { var cm = convert(kind, value, from, 'cm'); return cm >= 8 && cm <= 36; }
    return value >= 0;
  }

  // "1,5" and "1.5" are both one and a half; "1,500", "1,234.5" and "1 500" are thousands.
  function parse(text) {
    var t = String(text).trim().replace(/[\s\u00a0\u202f']/g, '').replace(/\u2212/g, '-');
    if (t.indexOf(',') >= 0) {
      if (t.indexOf('.') >= 0) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
      else t = /^-?\d{1,3}(,\d{2,3})*,\d{3}$/.test(t) && !/^-?0,/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    }
    return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
  }

  function format(value, places, kind, to) {
    if (kind === 'shoes') return String(to === 'cm' ? Math.round(value * 10) / 10 : Math.round(value * 2) / 2);
    if (value === 0) return '0';
    var a = Math.abs(value);
    if (a >= 1e15 || a < 1e-9) return value.toExponential(3).replace('e+', 'e');
    // Below 1, count significant figures instead of decimals, so 1 mm in miles is not shown as 0.
    var s = value.toFixed(a < 1 ? Math.min(20, places - 1 - Math.floor(Math.log10(a))) : places);
    return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '').replace(/^-0$/, '0') : s;
  }

  // Minutes a zone is ahead of UTC at one instant.
  function offsetAt(zone, ms) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = +x.value; });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000);
  }

  // The instant a wall clock in `zone` shows date "YYYY-MM-DD" and time "HH:MM".
  function instant(date, time, zone) {
    var d = date.split('-').map(Number), t = time.split(':').map(Number);
    var wall = Date.UTC(d[0], d[1] - 1, d[2], t[0], t[1]);
    var first = wall - offsetAt(zone, wall) * 60000;
    return wall - offsetAt(zone, first) * 60000;
  }

  // What the clock in `zone` shows at an instant.
  function wall(ms, zone) {
    var iso = new Date(ms + offsetAt(zone, ms) * 60000).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }

  var api = { KINDS: KINDS, convert: convert, possible: possible, parse: parse, format: format, offsetAt: offsetAt, instant: instant, wall: wall };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ConvertCore = api;
})(typeof self !== 'undefined' ? self : this);
