// The arithmetic in the Convert extension's page. Run: node --test extensions/tools/test/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../../clackpad/convert/pages/core.js', import.meta.url), 'utf8')
const mod = { exports: {} }
new Function('module', src)(mod)
const C = mod.exports
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not ${b}`)

test('known values', () => {
  near(C.convert('length', 1, 'mi', 'km'), 1.609344)
  near(C.convert('length', 6, 'ft', 'cm'), 182.88)
  near(C.convert('weight', 150, 'lb', 'kg'), 68.0388555)
  near(C.convert('temperature', 98.6, 'f', 'c'), 37)
  near(C.convert('temperature', -40, 'c', 'f'), -40)
  near(C.convert('volume', 1, 'gal', 'l'), 3.785411784)
  near(C.convert('volume', 1, 'ukpt', 'ml'), 568.26125)
  near(C.convert('area', 1, 'acre', 'sqft'), 43560)
  near(C.convert('speed', 60, 'mph', 'kmh'), 96.56064)
  near(C.convert('data', 100, 'mbit', 'mb'), 12.5)
})
test('every unit converts there and back', () => {
  for (const [k, d] of Object.entries(C.KINDS)) for (const a of Object.keys(d.units)) for (const b of Object.keys(d.units))
    near(C.convert(k, C.convert(k, 27, a, b), b, a), 27)
})
test('shoe sizes land on the usual chart', () => {
  const s = (v, a, b) => C.format(C.convert('shoes', v, a, b), 4, 'shoes', b)
  assert.equal(s(27, 'cm', 'eu'), '42.5'); assert.equal(s(24, 'cm', 'eu'), '38'); assert.equal(s(24, 'cm', 'uk'), '5.5')
  assert.equal(s(8, 'uk', 'usm'), '9'); assert.equal(s(38, 'eu', 'usw'), '7.5')
})
test('numbers as people type them', () => {
  for (const [t, v] of [['1.5', 1.5], ['1,5', 1.5], ['0,125', 0.125], ['1,500', 1500], ['1,00,000', 100000], ['1,234.5', 1234.5], ['1.234,5', 1234.5], ['1 500', 1500], ['.5', 0.5], ['5.', 5], ['−4', -4]]) assert.equal(C.parse(t), v, t)
  for (const t of ['', 'abc', '1.2.3', '--1', '1e5', '5kg']) assert.ok(Number.isNaN(C.parse(t)), t)
})
test('answers are readable', () => {
  assert.equal(C.format(2.54, 4), '2.54'); assert.equal(C.format(100, 4), '100'); assert.equal(C.format(0, 4), '0')
  assert.equal(C.format(6.21371e-7, 4), '0.0000006214'); assert.equal(C.format(0.0012345, 2), '0.0012'); assert.equal(C.format(0.99999, 2), '1'); assert.equal(C.format(1 / 3, 2), '0.33'); assert.equal(C.format(33.3333, 2), '33.33')
  assert.equal(C.format(1200, 2), '1200'); assert.equal(C.format(-0.00000000001, 4), '-1.000e-11')
})
test('impossible amounts', () => {
  assert.equal(C.possible('temperature', -300, 'c'), false); assert.equal(C.possible('temperature', -273.15, 'c'), true)
  assert.equal(C.possible('length', -1, 'm'), false); assert.equal(C.possible('shoes', 200, 'eu'), false)
})
test('time zones, including half hours, day changes and the two clock changes', () => {
  const go = (d, t, a, b) => { const w = C.wall(C.instant(d, t, a), b); return `${w.date} ${w.time}` }
  assert.equal(go('2026-01-15', '09:00', 'Asia/Kolkata', 'Europe/London'), '2026-01-15 03:30')
  assert.equal(go('2026-07-15', '09:00', 'Asia/Kolkata', 'Europe/London'), '2026-07-15 04:30')
  assert.equal(go('2026-01-15', '22:00', 'America/New_York', 'Asia/Tokyo'), '2026-01-16 12:00')
  assert.equal(go('2026-01-15', '02:00', 'Asia/Kathmandu', 'Etc/UTC'), '2026-01-14 20:15')
  assert.equal(go('2026-03-29', '01:30', 'Europe/London', 'Europe/London'), '2026-03-29 02:30') // skipped
  assert.equal(go('2026-10-25', '12:00', 'Europe/London', 'Etc/UTC'), '2026-10-25 12:00')
  assert.equal(go('2026-03-08', '03:30', 'America/New_York', 'Etc/UTC'), '2026-03-08 07:30')
})
