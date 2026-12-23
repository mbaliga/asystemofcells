// SPDX-License-Identifier: GPL-3.0-or-later
// A very small Arduino compiler and the chip to run it on. It turns pinMode, digitalWrite, delay and counted loops into
// real AVR machine code, and steps through that code at the chip's own 16 MHz. The app has neither: it takes a file that
// arduino-cli built on another machine. They are here so that a board on a web page can blink for a reason.
export class Trouble extends Error { constructor(message, line) { super(message); this.line = line; } }
function lexed(src) { const out = [], rx = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|\s+|[A-Za-z_]\w*|\d+|<=|\+\+|\+=|[-+*/(){};,=<#.]|./g; let line = 1; for (const [t] of src.matchAll(rx)) { if (!/^(\s|\/\/|\/\*)/.test(t)) out.push({ t, line }); line += t.split('\n').length - 1; } return out; }
export function compile(src) {
  const T = lexed(src); let i = 0; const at = () => T[i]?.t, line = () => T[Math.min(i, T.length - 1)]?.line ?? 1, no = (m, l = line()) => { throw new Trouble(m, l); };
  const eat = (t) => { if (at() !== t) no(at() === undefined ? `The sketch ends where a “${t}” should be.` : `Expected “${t}” before “${at()}”.`, t === ';' ? T[i - 1]?.line : undefined); return T[i++].t; };
  const consts = new Map([['LED_BUILTIN', 13], ['HIGH', 1], ['LOW', 0], ['OUTPUT', 1], ['INPUT', 0]]);
  const atom = () => { if (at() === '(') { i++; const v = sum(); eat(')'); return v; } const t = at(); if (/^\d+$/.test(t)) { i++; return +t; } if (consts.has(t)) { i++; return consts.get(t); } return no(`“${t}” isn’t declared.`); };
  const prod = () => { let v = atom(); while (at() === '*' || at() === '/') { const o = T[i++].t, w = atom(); if (o === '/' && !w) no('That divides by zero.'); v = o === '*' ? v * w : Math.trunc(v / w); } return v; };
  const sum = () => { let v = prod(); while (at() === '+' || at() === '-') v = T[i++].t === '+' ? v + prod() : v - prod(); return v; };
  const statement = () => {
    const l = line(), t = at();
    if (t === 'for') { i++; eat('('); eat('int'); const n = T[i++].t; eat('='); const from = sum(); eat(';'); eat(n); const le = at() === '<='; if (!le && at() !== '<') no('Count up with < or <=.'); i++; const to = sum() + (le ? 1 : 0); eat(';'); eat(n); eat('++'); eat(')'); const times = to - from; if (times > 255) no('This small compiler counts to 255.', l); return { for: Math.max(0, times), body: block() }; }
    if (!/^[A-Za-z_]/.test(t ?? '')) no(`“${t ?? 'the end'}” can’t start a line.`); i++; if (at() !== '(') no(`“${t}” isn’t something this small compiler knows.`, l); eat('('); const args = []; if (at() !== ')') { args.push(sum()); while (at() === ',') { i++; args.push(sum()); } } eat(')'); eat(';');
    const pin = () => { if (args[0] !== 13) no('This board has one light, on pin 13.', l); };
    if (t === 'pinMode') { pin(); return { ddr: args[1] }; } if (t === 'digitalWrite') { pin(); return { port: args[1] ? 1 : 0 }; } if (t === 'delay') { if (args[0] > 60000) no('Keep a delay under a minute.', l); return { wait: args[0] }; } return no(`“${t}” isn’t something this small compiler knows.`, l);
  };
  const block = () => { eat('{'); const out = []; while (at() !== '}') { if (at() === undefined) no('A “}” is missing at the end.'); out.push(statement()); } eat('}'); return out; };
  const fns = {}; while (i < T.length) { if (at() === '#') no('Libraries need the real compiler.'); if (at() === 'const' || at() === 'int') { if (at() === 'const') i++; eat('int'); const n = T[i++].t; eat('='); consts.set(n, sum()); eat(';'); } else if (at() === 'void') { i++; const n = T[i++].t; eat('('); eat(')'); fns[n] = block(); } else no(`“${at()}” can’t stand here.`); }
  if (!fns.setup) no('A sketch needs setup().', 1); if (!fns.loop) no('A sketch needs loop().', 1);
  /* machine code, one 16-bit word at a time */
  const w = []; const ldi = (r, v) => w.push(0xE000 | (v & 0xF0) << 4 | r - 16 << 4 | v & 15), rjmp = (to) => w.push(0xC000 | to - w.length - 1 & 0xFFF), calls = [];
  const emit = (list, depth = 0) => { for (const s of list) { if ('ddr' in s) w.push((s.ddr ? 0x9A00 : 0x9800) | 4 << 3 | 5); else if ('port' in s) w.push((s.port ? 0x9A00 : 0x9800) | 5 << 3 | 5); else if ('wait' in s) { if (!s.wait) continue; ldi(24, s.wait & 255); ldi(25, s.wait >> 8); calls.push(w.length); w.push(0); } else if (s.for) { if (depth > 5) throw new Trouble('That is too many loops inside loops.', 1); const r = 16 + depth; ldi(r, s.for); const top = w.length; emit(s.body, depth + 1); w.push(0x940A | r << 4, 0xF409, 0xC001); rjmp(top); } } };
  ldi(16, 0x08); w.push(0xBF0E); ldi(16, 0xFF); w.push(0xBF0D); emit(fns.setup); const loop = w.length; emit(fns.loop); rjmp(loop);
  const delay = w.length; ldi(30, 4000 & 255); ldi(31, 4000 >> 8); w.push(0x9731, 0xF7F1, 0x9701, 0xF7D1, 0x9508); for (const c of calls) w[c] = 0xD000 | delay - c - 1 & 0xFFF;
  const bytes = new Uint8Array(w.length * 2); w.forEach((v, k) => { bytes[k * 2] = v & 255; bytes[k * 2 + 1] = v >> 8; }); return bytes;
}
/** An ATmega328P, as much of it as such a program needs. */
export class Chip {
  constructor(flash) { this.f = flash; this.reset(); }
  reset() { this.pc = 0; this.r = new Uint8Array(32); this.z = false; this.stack = []; this.port = 0; this.ddr = 0; this.cycles = 0; this.halted = this.f[0] === 255 && this.f[1] === 255; }
  get lit() { return !!(this.ddr & 32 && this.port & 32); }
  /** Steps until this many cycles have gone by, and says for how much of that time the light was on. */
  run(until) {
    let on = 0; const { f, r } = this;
    while (this.cycles < until && !this.halted) {
      const was = this.cycles, lit = this.lit, op = f[this.pc * 2] | f[this.pc * 2 + 1] << 8; this.pc++; let c = 1;
      const hi = op >> 12, rel = (n, bits) => n >= 1 << bits - 1 ? n - (1 << bits) : n;
      if (hi === 0xE) r[16 + (op >> 4 & 15)] = op >> 4 & 0xF0 | op & 15;
      else if (hi === 0xC) { this.pc += rel(op & 0xFFF, 12); c = 2; } else if (hi === 0xD) { this.stack.push(this.pc); this.pc += rel(op & 0xFFF, 12); c = 3; }
      else if ((op & 0xFF00) === 0x9A00 || (op & 0xFF00) === 0x9800) { const io = op >> 3 & 31, b = 1 << (op & 7), k = io === 5 ? 'port' : io === 4 ? 'ddr' : null; if (k) this[k] = op & 0x200 ? this[k] | b : this[k] & ~b; c = 2; }
      else if ((op & 0xFF00) === 0x9700) { const d = 24 + (op >> 4 & 3) * 2, k = op & 15 | op >> 2 & 0x30; let v = (r[d] | r[d + 1] << 8) - k & 0xFFFF; c = 2; if (d === 30 && f[this.pc * 2] === 0xF1 && f[this.pc * 2 + 1] === 0xF7) { /* the inner wait: jump over the turns that change nothing */ const turns = Math.min(v, Math.max(0, Math.floor((until - this.cycles) / 4))); v -= turns; c += turns * 4; } r[d] = v & 255; r[d + 1] = v >> 8; this.z = v === 0; }
      else if ((op & 0xFC07) === 0xF401) { if (!this.z) { this.pc += rel(op >> 3 & 127, 7); c = 2; } } else if ((op & 0xFE0F) === 0x940A) { const d = op >> 4 & 31; r[d]--; this.z = r[d] === 0; }
      else if (op === 0x9508) { this.pc = this.stack.pop() ?? 0; c = 4; } else if ((op & 0xF800) === 0xB800 || op === 0) { /* out and nop: the stack lives elsewhere here */ } else { this.halted = true; }
      this.cycles += c; if (lit) on += this.cycles - was;
    }
    return on;
  }
}
