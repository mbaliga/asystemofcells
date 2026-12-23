/* An invented person's month. Every day is made here, reading by reading, and handed to the app's engine. */
import { SIGNALS } from './ebbflow-core.js';
const mul = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const START = Math.round(Date.UTC(2026, 10, 1) / 864e5), DAYS = 31; // Sunday 1 November to Tuesday 1 December 2026
const STEP = [0, 0, 0, 0, 0, .5, 2, 7, 11, 6, 4, 4, 6, 7, 4, 3, 4, 7, 12, 10, 6, 3, 1.5, .5], SCR = [2, .4, 0, 0, 0, 0, 1, 3, 3, 2, 2, 2.4, 3.4, 3, 2, 2, 2.2, 3, 4, 5, 6.4, 8, 9, 6], HR = [58, 56, 55, 54, 54, 56, 62, 74, 82, 76, 73, 72, 75, 76, 72, 71, 73, 80, 88, 82, 76, 71, 66, 61];
export function month(seed = 14) {
  const u = mul(seed), g = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, u()))) * Math.cos(6.283185 * u()), obs = []; const put = (key, day, hour, value, res = 'sample') => obs.push({ key, day, hour, value, res });
  let late = 0; // how late last night's phone use ran
  for (let i = 0; i < DAYS; i++) {
    const day = START + i, wd = (day + 3) % 7, odd = i === 30, move = g() * .9 + (wd === 5 ? .9 : wd === 6 ? -.8 : 0) - (odd ? 1.6 : 0);
    const sleep = odd ? 258 : 438 - 21 * late + 19 * g() + (wd > 4 ? 14 : 0), short = (436 - sleep) / 30, mid = odd ? 291 : 174 + 11 * late + 13 * g() + (wd > 4 ? 16 : 0);
    const steps = Math.max(1800, 8100 + 1500 * move + 900 * g()), ex = Math.max(0, Math.round(31 + 10 * move + 9 * g()));
    STEP.forEach((s, h) => { if (s) put('steps', day, h, Math.round(steps * s / 104 * (1 + .12 * g()))); });
    const st = obs.filter((o) => o.key === 'steps' && o.day === day).reduce((a, o) => a + o.value, 0);
    put('distance', day, 7, Math.round(st * (.74 + .012 * g())), 'day'); put('energy.active', day, 7, Math.round(st * .046 + ex * 3.1 + 14 * g()), 'day'); put('exercise.minutes', day, 18, ex, 'session');
    const dr = 1.1 * g(), rest = 57.4 + (odd ? .92 : 1.15) * short + 1.05 * g(); HR.forEach((b, h) => put('hr', day, h, b + (rest - 57.4) * .7 + 2.6 * move * (h > 6 && h < 21) + dr + 1.6 * g())); put('hr.resting', day, 8, Math.round(rest * 10) / 10, 'day'); put('hrv.rmssd', day, 7, Math.round((47 - (odd ? 2.6 : 3) * short + 3.4 * g()) * 10) / 10, 'day');
    put('sleep.minutes', day, 7, Math.round(sleep), 'day'); put('sleep.midpoint', day, 7, Math.round(mid), 'day');
    const nl = i === 29 ? 2.9 : g(), scr = 208 + 36 * nl + 9 * g() + (odd ? 30 : 0); SCR.forEach((s, h) => { if (s) put('screen.minutes', day, h, scr * s * (h > 20 ? 1 + .16 * Math.max(-2, nl) : 1) / 72 * (1 + .06 * g())); }); put('app.sessions', day, 23, Math.round(118 + 14 * nl + 12 * g()), 'session'); late = nl;
    if (u() > .12) { put('eeg.minutes', day, 10, Math.round(42 + 9 * g()), 'session'); put('eeg.usable', day, 10, odd ? .9 : Math.max(.6, Math.min(1, Math.round((.905 + .032 * g()) * 1000) / 1000)), 'session'); }
  }
  return obs;
}
export const KEYS = SIGNALS.map((s) => s.key);
/* 98 days of steps, for the part about change: noise around a level, as in the app's own test fixture */
export function season(seed = 3) { const u = mul(seed); return Array.from({ length: 98 }, () => 8000 + (u() - .5) * 1900); }
