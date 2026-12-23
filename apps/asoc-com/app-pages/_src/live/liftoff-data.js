// Sample contents of the phone: invented apps and people, plus the studio's own apps by their real logos. Glyphs are Liftoff's own (Glyphs.kt).
const TAU = Math.PI * 2;
/* M L C Q Z as in svg, O cx cy r is a circle, R l t r b rad a rounded box */
const cache = new Map();
export function path(x, d) {
  let o = cache.get(d); if (!o) { o = [...d.matchAll(/([MLCQZOR])([^MLCQZOR]*)/g)].map((m) => [m[1], (m[2].match(/-?[\d.]+/g) || []).map(Number)]); cache.set(d, o); }
  for (const [k, a] of o) {
    if (k === 'M') x.moveTo(a[0], a[1]); else if (k === 'L') for (let i = 0; i < a.length; i += 2) x.lineTo(a[i], a[i + 1]); else if (k === 'C') for (let i = 0; i < a.length; i += 6) x.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]);
    else if (k === 'Q') for (let i = 0; i < a.length; i += 4) x.quadraticCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3]); else if (k === 'Z') x.closePath(); else if (k === 'O') { x.moveTo(a[0] + a[2], a[1]); x.arc(a[0], a[1], a[2], 0, TAU); } else { x.moveTo(a[0] + a[4], a[1]); x.roundRect(a[0], a[1], a[2] - a[0], a[3] - a[1], a[4]); }
  }
}
export const G = {
  Music: 'O7 18 2.6O17 16 2.6M9.6 18L9.6 6.5L19.6 4.5L19.6 16M9.6 9.5L19.6 7.5', Camera: 'R3 7 21 19 2.5M8 7L9.5 4.5L14.5 4.5L16 7O12 13 3.4M17.8 10L17.9 10', Search: 'O10.5 10.5 6.5M15.4 15.4L20.5 20.5',
  Apps: '!R3 3 11 11 1.2R13 3 21 11 1.2R3 13 11 21 1.2R13 13 21 21 1.2', Bell: 'M6 16.5L6 11C6 7.5 8.7 5 12 5C15.3 5 18 7.5 18 11L18 16.5L19.5 18L4.5 18ZM10 20.5L14 20.5M12 3L12 5', Sliders: 'M4 7L20 7M4 17L20 17O9 7 2.2O15 17 2.2',
  Phone: 'M6.5 3.5L9.5 3.5L11 8L8.8 9.6C9.9 11.9 12.1 14.1 14.4 15.2L16 13L20.5 14.5L20.5 17.5C20.5 19.2 19.2 20.5 17.5 20.5C10 20 4 14 3.5 6.5C3.5 4.8 4.8 3.5 6.5 3.5Z', Message: 'M4 5L20 5L20 16L10 16L5.5 20L5.5 16L4 16Z',
  Globe: 'O12 12 8.5M3.5 12L20.5 12M12 3.5C8 8 8 16 12 20.5M12 3.5C16 8 16 16 12 20.5', Clock: 'O12 12 8.5M12 7L12 12L15.5 14', Image: 'R3 4.5 21 19.5 2M3.5 17L9 11.5L13 15.5L15.5 13L20.5 18O16 8.8 1.6',
  Calculator: 'R4 3 20 21 2M7.5 6.5L16.5 6.5M8.5 11L8.6 11M12 11L12.1 11M15.5 11L15.6 11M8.5 14.5L8.6 14.5M12 14.5L12.1 14.5M15.5 14.5L15.6 14.5M8.5 18L8.6 18M12 18L15.6 18', Mic: 'R9 3 15 14 3M5.5 11C5.5 14.6 8.4 17.5 12 17.5C15.6 17.5 18.5 14.6 18.5 11M12 17.5L12 21',
  Flashlight: 'M7 3L17 3L17 7L14.5 11L14.5 21L9.5 21L9.5 11L7 7ZM12 13.5L12 15.5', Moon: 'M19.5 14.5C18.4 18 15.2 20.5 11.5 20.5C6.8 20.5 3.5 17.2 3.5 12.5C3.5 8.8 6 5.6 9.5 4.5C8.4 9.9 14.1 15.6 19.5 14.5Z',
  Gear: 'O12 12 3.2O12 12 6.2' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `M${(12 + 6.2 * c).toFixed(2)} ${(12 + 6.2 * s).toFixed(2)}L${(12 + 8.8 * c).toFixed(2)} ${(12 + 8.8 * s).toFixed(2)}`; }).join(''),
  Radar: 'O12 12 9O12 12 5.2M12 12L18.4 5.6M8.2 8.4L8.3 8.5', Palette: 'M4 20L4 11C4 7 7 4 11 4L20 4M4 20L16.5 7.5O9 9 1.2O14.5 13.5 1.2O8 15.5 1.2', Close: 'M6 6L18 18M18 6L6 18', Doc: 'M6 3L14 3L19 8L19 21L6 21ZM14 3L14 8L19 8M9 13L16 13M9 17L16 17', Check: 'M5 12.5L10 17.5L19 7', Back: 'M15 5L8 12L15 19', Home: '!M12 4L21 12L18 12L18 19L6 19L6 12L3 12Z', Chevron: 'M9 6L15 12L9 18',
};
export function glyph(x, name, cx, cy, size, color, w = 2.1) { const d = G[name], f = d[0] === '!'; x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(size / 24, size / 24); x.beginPath(); path(x, f ? d.slice(1) : d); if (f) { x.fillStyle = color; x.fill(); } else { x.strokeStyle = color; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(); } x.restore(); }

/* icons on a 48 box: [f, colour, path] fills, [s, colour, path, width] strokes */
const I = {
  Phone: ['#1C8258', ['s', '#fff', 'M16 10L20 10L22.5 17.5L19 20C20.8 23.8 24.2 27.2 28 29L30.5 25.5L38 28L38 32C38 35 36 37.5 33 37.5C20.5 36.5 11 27.5 10.5 15C10.5 12 13 10 16 10Z', 3]],
  Messages: ['#2C67E0', ['f', '#fff', 'R9 11 39 32 6M14 30L14 39L24 31Z'], ['s', '#2C67E0', 'M16 18.500L32 18.500M16 25L26 25', 2.8]],
  Camera: ['#E8E4DA', ['f', '#1A1D23', 'O24 24 13.5'], ['f', '#35506B', 'O24 24 8'], ['f', '#0E1319', 'O24 24 4'], ['f', '#fff', 'O20 19.5 2.2'], ['f', '#D8502F', 'O39 9.5 2.2']],
  Calendar: ['#F6F3EC', ['f', '#CF4530', 'R0 0 48 14 0'], ['f', '#1D2127', 'O14 23 2.200O24 23 2.200O34 23 2.200O14 32 2.200O34 32 2.200O14 41 2.200O24 41 2.2'], ['f', '#CF4530', 'O24 32 4.6']],
  Clock: ['#11151C', ['s', '#fff', 'O24 24 14', 2.4], ['s', '#fff', 'M24 15L24 24L30.5 28', 3], ['f', '#F0703A', 'O24 10 2.1']],
  Calculator: ['#242A33', ['f', '#fff', 'R10 10 22 22 3R26 10 38 22 3R10 26 22 38 3'], ['f', '#F0803A', 'R26 26 38 38 3'], ['s', '#fff', 'M29 30.500L35 30.500M29 34L35 34', 2], ['s', '#242A33', 'M13 16L19 16M16 13L16 19M29 16L35 16M13.5 29.500L18.5 34.500M18.5 29.500L13.5 34.5', 2]],
  Maps: ['#DCE8D2', ['s', '#8FC1E8', 'M-2 34C10 28 14 40 26 38C38 36 40 44 50 40', 9], ['s', '#fff', 'M-2 12L50 22M30 -2L18 50', 5], ['f', '#D8452F', 'M30 31C30 31 21.5 23.5 21.5 17C21.5 12 25.3 8.5 30 8.500C34.7 8.5 38.5 12 38.5 17C38.5 23.5 30 31 30 31Z'], ['f', '#fff', 'O30 17 3.2']],
  Music: ['#15181E', ['f', '#FF6A55', 'O16 33 5.500O33 29 5.5'], ['s', '#FF6A55', 'M20 33L20 14L37 10L37 29M20 20L37 16', 3.2]],
  Weather: ['#2E74B5', ['f', '#FFD061', 'O31 17 8'], ['f', '#fff', 'O18 29 7.500O28 27.5 8.500O35 31 5.500R12 29 38 36.5 4']],
  Notes: ['#F4D36C', ['s', '#4A3A12', 'M12 15L36 15M12 23L36 23M12 31L26 31', 3]],
  Settings: ['#7D8794', ['s', '#fff', 'O24 24 11O24 24 5M35 24L40 24M8 24L13 24M24 8L24 13M24 35L24 40M31.8 16.200L35.3 12.700M12.7 35.300L16.2 31.800M31.8 31.800L35.3 35.300M12.7 12.700L16.2 16.2', 3]],
  Radio: ['#7B2F22', ['s', '#F5E3C8', 'M9 24L39 24', 2.6], ['s', '#F5E3C8', 'M14 19L14 29M19 21L19 27M24 21L24 27M34 21L34 27', 2.2], ['s', '#FFC04A', 'M29 15L29 33', 3.4]],
  Drift: ['#0D2C3D', ['f', '#F3E6BF', 'M35 29C32.5 36 24 39 17.5 35.500C10 31.5 8.5 21.5 14 15C16 12.6 18.5 11.2 21 10.700C17.5 21 24.5 30.5 35 29Z'], ['f', '#F3E6BF', 'O33 13 1.800O38 20 1.3']],
  Echoes: ['#0F4A43', ['f', '#B9F2DC', 'O24 30 4'], ['s', '#B9F2DC', 'M15 26C17 20 31 20 33 26M9.5 21C13 10.5 35 10.5 38.5 21', 3]],
  Garden: ['#E3EDDA', ['f', '#3B7D3A', 'M24 34C12 32 9 22 11 12C23 12 28 21 24 34Z'], ['f', '#6BAA4E', 'M24 34C25 24 31 19 39 19C39 28 34 34 24 34Z'], ['s', '#24521F', 'M24 41L24 32', 2.6]],
  Harbor: ['#0E3A56', ['s', '#fff', 'M8 17C12 12 16 12 20 17C24 22 28 22 32 17C35 13.5 38 13 41 15', 3], ['s', '#7FD3E8', 'M8 26C12 21 16 21 20 26C24 31 28 31 32 26C35 22.5 38 22 41 24', 3], ['s', '#fff', 'M8 35C12 30 16 30 20 35C24 40 28 40 32 35C35 31.5 38 31 41 33', 3]],
  Inkwell: ['#F3EFE6', ['f', '#16305E', 'M24 8C31 18 35 23.5 35 29C35 35.5 30 40 24 40C18 40 13 35.5 13 29C13 23.5 17 18 24 8Z'], ['s', '#F3EFE6', 'M18.5 29C18.5 32.5 21 35 24 35', 2.4]],
  Journal: ['#5A3726', ['f', '#F6EBD8', 'R12 9 37 39 3'], ['f', '#CC4A33', 'M28 9L33 9L33 22L30.5 19.500L28 22Z'], ['s', '#5A3726', 'M17 27L32 27M17 32.500L27 32.5', 2.4]],
  Kettle: ['#E0643A', ['f', '#FFF1E0', 'M10 19L33 19L33 28C33 34 28.5 38 21.5 38C14.5 38 10 34 10 28Z'], ['s', '#FFF1E0', 'M33 22C39 21 39 31 32 30.500M17 14C17 11 20 11 20 8M25 14C25 11 28 11 28 8', 2.6]],
  Lantern: ['#17191E', ['f', '#FFE08A', 'M20 20L28 20L41 48L7 48Z'], ['f', '#F4F4F2', 'R19 7 29 21 2.5']],
  Marlin: ['#0A5F7C', ['f', '#fff', 'M10 31C16 13 27 8 36 9C30 15 30 24 35 31Z'], ['s', '#7ED6E6', 'M6 37C10 33.5 14 33.5 18 37C22 40.5 26 40.5 30 37C34 33.5 38 33.5 42 37', 3]],
  Quill: ['#EFE8DA', ['f', '#1F3A5A', 'M38 8C22 10 13 22 13 34C26 34 37 24 38 8Z'], ['s', '#EFE8DA', 'M32 14L16 32', 1.8], ['s', '#1F3A5A', 'M18 29L10 40', 2.6]],
  Tally: ['#F4F3EE', ['s', '#20242A', 'M13 12L13 36M20 12L20 36M27 12L27 36M34 12L34 36', 3], ['s', '#C8402C', 'M8 32L40 16', 3]],
  Umbrella: ['#1D3F7C', ['f', '#FFC933', 'M8 25C8 15 15 9 24 9C33 9 40 15 40 25C36.5 22 33 22 29.5 25C26 22 22 22 18.5 25C15 22 11.5 22 8 25Z'], ['s', '#fff', 'M24 24L24 36C24 40.5 30 40.5 30 36', 2.6]],
  Voyage: ['#F2B544', ['f', '#fff', 'O33 15 5'], ['f', '#27455A', 'M2 40L18 17L28 31L32 26L46 40Z'], ['f', '#fff', 'M18 17L22.5 23.300L18.5 25L14.5 22Z']],
  Zest: ['#CFDC3F', ['f', '#FFFDE8', 'O24 24 15'], ['f', '#E9B82B', 'O24 24 12.5'], ['s', '#FFFDE8', 'M24 11L24 37M11 24L37 24M15 15L33 33M33 15L15 33', 2]],
};
const L = (n, slug) => ({ n, slug, k: 'app', id: n }), N = (n) => ({ n, i: n, k: 'app', id: n });
export const APPS = [L('Alloy', 'alloy'), L('Animalcules', 'animalcules'), L('Argonautica', 'argonautica'), L('Assay', 'assay'), L('Bocal', 'bocal'), L('Brwzr', 'brwzr'), N('Calculator'), N('Calendar'), N('Camera'), L('Clackpad', 'clackpad'), N('Clock'), L('Crocodyl', 'crocodyl'), N('Drift'), L('Ebbflow', 'ebbflow'), N('Echoes'), L('Fonebrew', 'fonebrew'), L('Fotoz', 'fotoz'), L('Fylz', 'fylz'), N('Garden'), L('HAfx Studio', 'hafx'), N('Harbor'), N('Inkwell'), N('Journal'), N('Kettle'), N('Lantern'), N('Maps'), N('Marlin'), N('Messages'), N('Music'), L('Nooz', 'nooz'), N('Notes'), L('Odyssey', 'odyssey'), L('Orrery', 'orrery'), N('Phone'), L('Picture This', 'picture-this'), L('Ping', 'ping'), N('Quill'), N('Radio'), L('Runout', 'runout'), N('Settings'), N('Tally'), L('Typewright', 'typewright'), N('Umbrella'), N('Voyage'), N('Weather'), L('You’ve got Mail', 'youve-got-mail'), N('Zest')];
export const A = Object.fromEntries(APPS.map((a) => [a.n, a]));
const P = (n) => ({ n, k: 'p', id: 'p:' + n }), F = (n, g) => ({ n, g, k: 'f', id: 'f:' + n }), S = (n, tab, kw) => ({ n, tab, kw, k: 's', g: 'Sliders', id: 's:' + n });
export const PEOPLE = ['Mara Lind', 'Theo', 'Ines Duarte', 'Jo', 'Marcus Bell', 'Wren', 'Priya', 'Oskar'].map(P);
export const FILES = [F('March invoice.pdf', 'Doc'), F('Marina at dusk.jpg', 'Image'), F('Market list.txt', 'Doc'), F('Boarding pass.pdf', 'Doc'), F('Photos from Sunday', 'Image'), F('Lease, signed.pdf', 'Doc'), F('Launch plan.txt', 'Doc'), F('Voice note 12.m4a', 'Music'), F('Passport scan.jpg', 'Image'), F('Recipe, lentils.txt', 'Doc')];
/* rows of Liftoff's own settings, by the names and tabs they have there */
export const SETTINGS = [S('Side margin', 'Home'), S('Top margin', 'Home'), S('Bottom margin', 'Home'), S('Calm home screen (Glance)', 'Home'), S('Clock style', 'Home'), S('Clock size', 'Home'), S('Pinch changes grid density', 'Home'), S('Light / dark', 'Look', ['dark', 'night']), S('Accent', 'Look', ['colour', 'color']), S('Icon shape', 'Look'), S('Glance wallpaper', 'Look', ['background']), S('Font', 'Look'), S('Drawer shortcuts', 'Apps'), S('Hidden apps', 'Apps'), S('Radar layout', 'Radar', ['search', 'orbit']), S('Web suggestions', 'Radar'), S('Comms size', 'Side panel'), S('Default view', 'Side panel'), S('Interface sounds', 'System', ['click']), S('Launcher vibration', 'System', ['haptic']), S('Backup and restore', 'System', ['export']), S('Home settings', 'Home', ['launcher', 'settings', 'preferences', 'layout', 'ground control'])];
const U = (n) => A[n] || PEOPLE.find((p) => p.n === n);
export const USED = ['Messages', 'Phone', 'Mara Lind', 'Camera', 'Fotoz', 'You’ve got Mail', 'Calendar', 'Runout', 'Maps', 'Theo', 'Nooz', 'Clackpad', 'Weather', 'Fylz', 'Notes', 'Orrery', 'Jo', 'Clock', 'Music', 'Odyssey', 'Settings', 'Brwzr', 'Ines Duarte', 'Crocodyl', 'Radio', 'Calculator', 'Kettle', 'Bocal', 'Journal', 'Ping', 'Voyage', 'Alloy', 'Marlin', 'Wren', 'Garden', 'Echoes', 'Zest', 'Fonebrew', 'Drift', 'Tally', 'Animalcules', 'Lantern', 'Harbor', 'Quill'].map(U);
export const DATA = { apps: APPS, people: PEOPLE, files: FILES, settings: SETTINGS, used: USED };
/* Comms: c is the category the app files a notification under (NotificationClass.kt) */
const R = (id, app, head, sub, t, c, msg) => ({ id, app, head, sub, t, c, msg });
export const ROWS = [R('mara', 'Messages', 'Are we still on for six?', 'Mara Lind', '17:42', 'm', 1), R('ines', 'You’ve got Mail', 'The contract, second draft', 'Ines Duarte', '17:36', 'm', 1), R('theo', 'Phone', 'Missed call', 'Theo', '17:20', 'm'), R('dent', 'Calendar', 'Dentist at 18:30', 'Marsh Street, second floor', '17:15', 'a'), R('rain', 'Weather', 'Rain from seven', 'Clears before midnight', '16:58', 'n'), R('orr', 'Orrery', 'Two tasks moved today', 'Garden shed is nearly done', '16:40', 'n')];
/* in the order they land on top */
export const MORE = [R('zest', 'Zest', 'Two lunches for one', 'Until Sunday', '17:44', 'n'), R('voy', 'Voyage', 'Lisbon is waiting', 'Weekends from Friday', '17:45', 'n'), R('jo', 'Messages', 'Photos from Sunday, at last', 'Jo', '17:46', 'm', 1), R('nooz', 'Nooz', 'Five stories for tonight', 'Your evening paper', '17:47', 'n'), R('code', 'Harbor', '482 196 is your sign-in code', 'Harbor', '17:47', 'a'), R('ket', 'Kettle', 'You have not brewed today', 'A gentle reminder', '17:48', 'n'), R('quill', 'Quill', 'Your streak is safe', 'For now', '17:49', 'n')];

let img = {};
export const setImages = (m) => { img = m; };
/** An app's icon with its corner a [round] of 0..1 of half its side (0.26 is the drawer's square, 1 is Radar's circle). */
export function icon(x, a, cx, cy, s, round = .52, tint = null) {
  x.save(); x.beginPath(); x.roundRect(cx - s / 2, cy - s / 2, s, s, s / 2 * round); x.clip(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 48, s / 48);
  if (tint) { x.fillStyle = tint.plate; x.fillRect(0, 0, 48, 48); }
  if (a.slug) { const m = img[a.slug]; if (m) { x.drawImage(m, -1, -1, 50, 50); } else { x.fillStyle = '#1A1D24'; x.fillRect(0, 0, 48, 48); } }
  else { const d = I[a.i]; x.fillStyle = d[0]; x.fillRect(0, 0, 48, 48); x.lineCap = x.lineJoin = 'round'; for (let j = 1; j < d.length; j++) { const q = d[j]; x.beginPath(); path(x, q[2]); if (q[0] === 'f') { x.fillStyle = q[1]; x.fill(); } else { x.strokeStyle = q[1]; x.lineWidth = q[3]; x.stroke(); } } }
  x.restore();
}
export const SLUGS = APPS.filter((a) => a.slug).map((a) => a.slug);
