// SPDX-License-Identifier: GPL-3.0-or-later
import { $, intake, root, pack } from './common.js';
import { look } from './read.js';
import { drawStrip } from './strip.js';
import { SHIPPED, OWN } from '../engine/theme.js';
const go = async (t) => { try { sessionStorage.setItem('run', t); location.href = new URL('runs/index.html#held', root); } catch { location.href = new URL('runs/index.html#run=' + await pack(t), root); } };
intake(async (f) => go(await f.text())); $('#paste').addEventListener('click', () => { location.href = new URL('runs/index.html#paste', root); });
const text = await (await fetch(new URL('samples/export-limit.run.jsonl', root))).text(); drawStrip($('#strip'), look(text).steps, { pick: (l) => { location.href = new URL(`runs/index.html#sample,${l}`, root); } });
$('.peek').textContent = text.split('\n').slice(3, 6).map((l) => (l.length > 230 ? `${l.slice(0, 230)}…` : l)).join('\n\n');
$('#sw').innerHTML = Object.entries(SHIPPED).map(([n, t]) => `<a href="${new URL(`themes/index.html#${n}`, root)}"><i style="--bg:${OWN[t.mode].background};--fd:${OWN[t.mode].field};--ac:${t.accent}"></i>${n}</a>`).join('');
