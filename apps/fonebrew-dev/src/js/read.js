// SPDX-License-Identifier: GPL-3.0-or-later
// Everything the page shows of a run, worked out in one go so that it can happen away from the page.
import { open } from '../engine/sessions.js';
import { readRecord, facts, files, describe, check } from '../engine/record.js';
import { LABELS } from '../engine/drift.js';
import { stripData } from './strip.js';
export function look(text) {
  const o = open(text), r = readRecord(o.text), f = facts(r), signs = f.signs.map((s) => ({ ...s, label: LABELS[s.kind], line: s.line ?? r.entries.findIndex((e) => e.step === s.step) }));
  const lines = r.entries.map((e, i) => { const d = describe(e); return d && { ...d, i, more: d.more && d.more.length > 200000 ? d.more.slice(0, 200000) : d.more }; }).filter(Boolean);
  return { tool: o.tool, unreadable: o.unreadable + r.skipped, record: o.text, title: r.start.objective?.text?.split('\n')[0] || r.start.title || 'A run', asked: r.start.objective?.text ?? '', left: r.start.contents === 'left_out', facts: { ...f, signs }, files: files(r).map((x) => ({ path: x.path, read: x.read, changed: x.changed, acts: [...x.acts], plus: x.plus, minus: x.minus })), lines, steps: stripData(r, signs), wrong: o.tool ? [] : check(o.text).problems.slice(0, 50), problem: r.problem };
}
