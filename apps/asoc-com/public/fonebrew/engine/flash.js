// SPDX-License-Identifier: GPL-3.0-or-later
// Puts a built program on an Arduino over a serial line: reads the Intel HEX file, talks STK500 v1 to the boot program,
// and asks the board what it is before a byte is written. Follows IntelHex, Stk500, AvrParts and UsbFlasher, words and all.
export function parseHex(text) {
  const mem = new Map(); let upper = 0; const no = (m) => { throw new Error(m); };
  for (const raw of text.split('\n')) {
    const s = raw.trim(); if (!s) continue; if (s[0] !== ':') no("record must start with ':'"); if (s.length % 2 === 0) no('odd hex length');
    const b = s.slice(1).match(/../g).map((h) => /^[0-9a-f]{2}$/i.test(h) ? parseInt(h, 16) : no(`non-hex '${h}'`)); if (b.length < 5) no('record too short');
    const [count, hi, lo, type] = b, addr = hi << 8 | lo; if (b.length !== 5 + count) no('length mismatch');
    if ((0x100 - (b.slice(0, -1).reduce((x, y) => x + y, 0) & 255) & 255) !== b.at(-1)) no('bad checksum');
    if (type === 0) for (let i = 0; i < count; i++) mem.set(upper + addr + i, b[4 + i]); else if (type === 1) break; else if (type === 2) upper = (b[4] << 8 | b[5]) * 16; else if (type === 4) upper = (b[4] << 8 | b[5]) << 16; else no(`unsupported record type ${type}`);
  }
  if (!mem.size) return { base: 0, bytes: new Uint8Array(0) }; const keys = [...mem.keys()], min = Math.min(...keys), out = new Uint8Array(Math.max(...keys) - min + 1).fill(255);
  for (const [a, v] of mem) out[a - min] = v; return { base: min, bytes: out };
}
export function writeHex(bytes) {
  const h = (v) => v.toString(16).toUpperCase().padStart(2, '0'), rec = (addr, type, data) => { const b = [data.length, addr >> 8, addr & 255, type, ...data]; return ':' + b.map(h).join('') + h(0x100 - (b.reduce((x, y) => x + y, 0) & 255) & 255); };
  const out = []; for (let i = 0; i < bytes.length; i += 16) out.push(rec(i, 0, [...bytes.slice(i, i + 16)])); return [...out, ':00000001FF', ''].join('\n');
}
export const pages = ({ base, bytes }, size) => { const out = []; for (let i = 0; i < bytes.length; i += size) out.push({ address: base + i, data: bytes.slice(i, i + size) }); return out; };

const part = (signature, name, flash, page, speaks) => ({ signature, name, flash, page, speaks });
export const PARTS = [part(0x1E950F, 'ATmega328P', 32768, 128, 'STK500V1'), part(0x1E9514, 'ATmega328', 32768, 128, 'STK500V1'), part(0x1E9406, 'ATmega168', 16384, 128, 'STK500V1'), part(0x1E9587, 'ATmega32U4', 32768, 128, 'AVR109'), part(0x1E9801, 'ATmega2560', 262144, 256, 'STK500V2')];

const C = { SYNC: 0x30, ENTER: 0x50, LEAVE: 0x51, ADDRESS: 0x55, PAGE: 0x64, SIGN: 0x75, EOP: 0x20, OK: 0x10, IN: 0x14 };
export class Stk500 {
  constructor(link, wait) { this.link = link; this.wait = wait; }
  async connect() { this.link.dtr(true); await this.wait(30); this.link.dtr(false); await this.wait(50); let last; for (let i = 0; i < 6; i++) { this.link.drain(); try { await this.send([C.SYNC, C.EOP]); return; } catch (e) { last = e; await this.wait(150); } } throw new Error(`no sync after 6 tries: ${last.message}`); }
  signature() { return this.send([C.SIGN, C.EOP], 3); }
  async program(list, seen) { await this.send([C.ENTER, C.EOP]); for (const p of list) { const w = p.address / 2; await this.send([C.ADDRESS, w & 255, w >> 8 & 255, C.EOP]); await this.send([C.PAGE, p.data.length >> 8, p.data.length & 255, 0x46, ...p.data, C.EOP]); await seen?.(p); } await this.send([C.LEAVE, C.EOP]); }
  async send(frame, want = 0) { this.link.write(frame); const a = this.link.read(1); if (a[0] !== C.IN) throw new Error(`expected INSYNC (0x14), got ${a.length ? '0x' + a[0].toString(16) : 'nothing'}`); const data = this.link.read(want), b = this.link.read(1); if (b[0] !== C.OK) throw new Error('expected OK (0x10)'); return data; }
}
/** The app's own order of events: read the file, wake the board, ask what it is, and only then write. */
export async function flash(link, hex, { say, wait, expected = PARTS[0], seen }) {
  await say('Reading the file'); const image = parseHex(hex); if (!image.bytes.length) throw new Error('That .hex file is empty.');
  await say('Waking the board'); const stk = new Stk500(link, wait); await stk.connect();
  await say('Asking the board what it is'); const s = await stk.signature(), sig = s[0] << 16 | s[1] << 8 | s[2], found = PARTS.find((p) => p.signature === sig);
  const name = s.map((v) => v.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  if (!found) throw new Error(`The board says it is ${name}, which Fonebrew doesn’t know. Nothing was written.`);
  if (found.speaks !== 'STK500V1') throw new Error(`That’s a ${found.name}, which takes files in a way Fonebrew can’t send (${found.speaks}). Nothing was written.`);
  if (found.name !== expected.name) throw new Error(`This is a ${found.name}, but the .hex was marked as being for a ${expected.name}. Nothing was written.`);
  if (image.base + image.bytes.length > found.flash) throw new Error(`This file needs ${image.base + image.bytes.length} bytes and a ${found.name} has ${found.flash}. Nothing was written.`);
  await say(`Writing ${image.bytes.length} bytes to the ${found.name}`); await stk.program(pages(image, found.page), seen);
  await say(`Done. ${image.bytes.length} bytes are on the ${found.name}.`); return found;
}
/** The other end of the cable, played by the page: the boot program of a board, and its flash. */
export class Bootloader {
  constructor(sig = PARTS[0].signature) { this.sig = sig; this.flash = new Uint8Array(32768).fill(255); this.out = []; this.address = 0; this.onrun = null; }
  dtr() {} drain() { this.out = []; } read(n) { return this.out.splice(0, n); }
  write(f) {
    const [c] = f, ok = (...d) => this.out.push(C.IN, ...d, C.OK); if (f.at(-1) !== C.EOP) return void this.out.push(0x15);
    if (c === C.SIGN) ok(this.sig >> 16, this.sig >> 8 & 255, this.sig & 255); else if (c === C.ADDRESS) { this.address = (f[1] | f[2] << 8) * 2; ok(); } else if (c === C.PAGE) { const n = f[1] << 8 | f[2]; this.flash.set(f.slice(4, 4 + n), this.address); ok(); } else { ok(); if (c === C.LEAVE) this.onrun?.(this.flash); }
  }
}
