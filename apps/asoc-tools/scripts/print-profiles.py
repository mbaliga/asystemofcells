#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Turns OrcaSlicer's printer profiles into one file per maker for Print, plus the printer list the page draws.

    python3 -I print-profiles.py <orca>/resources/profiles <out folder>

Presets stay as OrcaSlicer wrote them (inheritance is resolved in the browser, src/print/presets.js); only fields that
nothing here reads are dropped. The profiles are OrcaSlicer's, under AGPL-3.0."""
import json, os, re, sys

src, out = sys.argv[1], sys.argv[2]
LIB = 'OrcaFilamentLibrary'
DROP = {'type', 'from', 'version', 'description', 'setting_id', 'url', 'is_custom_defined', 'renamed_from'}
load = lambda p: json.load(open(p, encoding='utf-8'))
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
os.makedirs(out, exist_ok=True)
listing, notes = [], []

for vf in sorted(f for f in os.listdir(src) if f.endswith('.json') and f != 'blacklist.json'):
    vid, V = vf[:-5], load(f'{src}/{vf}')
    B = {'maker': vid, 'machine': {}, 'process': {}, 'filament': {}}
    for kind, key in (('machine', 'machine_list'), ('process', 'process_list'), ('filament', 'filament_list')):
        for e in V.get(key, []):
            try: j = load(f"{src}/{vid}/{e['sub_path']}")
            except Exception as err: notes.append(f"{vid}: {e['name']}: {type(err).__name__}"); continue
            B[kind].setdefault(e['name'], {k: v for k, v in j.items() if k not in DROP and k != 'name'})
    M = B['machine']
    def get(name, key, n=0):
        j = M.get(name)
        return None if j is None or n > 16 else j[key] if key in j else get(j.get('inherits'), key, n + 1)
    for mm in V.get('machine_model_list', []):
        try: model = load(f"{src}/{vid}/{mm['sub_path']}")
        except Exception as err: notes.append(f"{vid}: {mm['name']}: {type(err).__name__}"); continue
        kin = {}
        for name, j in M.items():
            if j.get('instantiation') == 'true' and get(name, 'printer_model') == model['name']:
                kin.setdefault(str(get(name, 'printer_variant') or ''), name)
        if not kin: notes.append(f"{vid}: {model['name']}: no printer preset"); continue
        order = [n.strip() for n in model.get('nozzle_diameter', '').split(';')]
        kin = dict(sorted(kin.items(), key=lambda kv: order.index(kv[0]) if kv[0] in order else 99))
        first = next(iter(kin.values()))
        area, H = get(first, 'printable_area') or [], get(first, 'printable_height')
        area = area.split(',') if isinstance(area, str) else area
        H = H[0] if isinstance(H, list) else H
        try: P = [[round(float(c), 1) for c in p.split('x')] for p in area]; H = float(H)
        except (TypeError, ValueError): notes.append(f"{vid}: {model['name']}: no printable volume"); continue
        xs, ys = [p[0] for p in P], [p[1] for p in P]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        r = [((x - cx) ** 2 + (y - cy) ** 2) ** .5 for x, y in P]
        rnd = len(P) > 8 and max(r) - min(r) < 0.02 * max(r)
        bed = ['o', round(cx, 1), round(cy, 1), round(max(r), 1)] if rnd else [min(xs), min(ys), max(xs), max(ys)] if len(P) == 4 else P
        frame = {'corexy': 'c', 'hbot': 'c', 'delta': 'd', 'i3': 'i'}.get(get(first, 'printer_structure'), 'd' if rnd else 'u')
        listing.append([vid, model['name'], bed, round(H, 1), kin, frame, model.get('default_bed_type', ''), model.get('model_id', '')])
    json.dump(B, open(f'{out}/{slug(vid)}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

json.dump(listing, open(f'{out}/printers.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(listing), 'printers,', sum(len(p[4]) for p in listing), 'printer and nozzle pairs')
print('\n'.join(notes))
