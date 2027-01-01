// What each demonstration shows: the board, the choices a visitor gets and the steps each choice takes in the app.
import { ALLOY } from './lib.mjs';
const { templateJoints } = await import(`${ALLOY}/packages/core/templates/pcb-enclosure/index.js`);
const tpl = (template) => (set) => [{ op: 'apply_template', template, set }];
const X = (dir) => 'xyz.mdhv.' + dir;
const set = (dir, value) => ({ op: 'ext_set', id: X(dir), key: 'settings', value });
const power = (w) => [{ op: 'set_condition', list: 'heat', item: { id: 'board', target: { pcb: 'BOARD' }, power_W: w } }];
const vents = (on) => (P) =>
  on ? [] : P.features.filter((f) => f.type === 'slot').map((f) => ({ op: 'update_feature', id: f.id, set: { suppressed: true } }));
const mount = (dir, opts) => ({ options: opts.map(([key, label, ch]) => ({ key, label, choices: ch })), tpl: dir });
const M = (dir, key, label, choices, extra = {}) => ({
  options: [{ key, label, choices: choices.map(([v, l, s]) => ({ v, label: l, ops: v === 'off' ? [] : tpl(dir)(s) })) }],
  ...extra,
});
export const RECIPES = {
  'joint-creep': {
    board: 2,
    brief: 'case for this board',
    verbose: true,
    item: ['xyz.mdhv.joint-creep', 'joint-creep'],
    options: [
      {
        key: 'mat',
        label: 'Printed in',
        choices: [
          ['pla', 'PLA'],
          ['petg', 'PETG'],
          ['asa', 'ASA'],
        ].map(([v, label]) => ({ v, label, ops: ['Shell', 'Cap'].map((b) => ({ op: 'set_body_material', body: b, material: v })) })),
      },
      {
        key: 'hot',
        label: 'Kept',
        choices: [
          [25, 'Indoors, 25 °C'],
          [55, 'In a hot car, 55 °C'],
        ].map(([v, label]) => ({
          v,
          label,
          ops: (P) => {
            const f = P.features.find((x) => x.type === 'enclosure'),
              js = templateJoints(f, f.spec, P.pcb);
            if (!js.length) throw new Error('no screws');
            return [
              ...js.map((joint) => ({ op: 'set_joint', joint })),
              {
                op: 'set_duty',
                duty: {
                  preset: 'demo',
                  placeholder: false,
                  life: { years: 5, hours_per_day: 1, target_years: 5 },
                  shots: { per_day: 1, total: 1825, peak_g: 20, pulse_ms: 2 },
                  vibration: {
                    preset: 'handheld',
                    psd: [
                      [10, 0.005],
                      [2000, 0.0005],
                    ],
                    hours: 50,
                  },
                  temperature: { min_C: 10, max_C: v, cycles_per_day: 1 },
                  humidity: 'dry',
                  safety_factor: 1,
                },
              },
            ];
          },
        })),
      },
    ],
  },
  'desk-stand': M('desk-stand', 'stand', 'Stand', [
    ['feet', 'Level', { stand: 'feet' }],
    ['tall', 'Taller', { stand: 'feet', height: 10 }],
    ['tilt', 'Tilted', { stand: 'tilt', tilt: 15 }],
    ['off', 'Without', null],
  ]),
  'wall-mount': M(
    'wall-mount',
    'hole',
    'Holes',
    [
      ['round', 'Screw holes', { hole: 'round' }],
      ['keyhole', 'Keyholes', { hole: 'keyhole' }],
      ['off', 'Without', null],
    ],
    { brief: 'case for this board' },
  ),
  'din-rail': M('din-rail', 'latch', 'Clip', [
    ['snap', 'Snap latch', { latch: 'snap' }],
    ['slide', 'Slide on', { latch: 'slide' }],
    ['off', 'Without', null],
  ]),
  'strain-relief': M('strain-relief', 'cable', 'Cable', [
    ['3', '3 mm', { cable: 3 }],
    ['5', '5 mm', { cable: 5 }],
    ['8', '8 mm', { cable: 8 }],
    ['off', 'Without', null],
  ]),
  'battery-bay': M('battery-bay', 'cell', 'Cells', [
    ['aa2', '2 AA', { cell: 'AA', count: 2 }],
    ['aaa3', '3 AAA', { cell: 'AAA', count: 3 }],
    ['18650', '1 18650', { cell: '18650', count: 1 }],
    ['off', 'Without', null],
  ]),
  'print-cost': {
    kind: 'cost',
    field: 'overhang',
    options: [
      {
        key: 'case',
        label: 'Case',
        choices: [
          ['sleeve', 'Sleeve'],
          ['clamshell', 'Two halves'],
          ['slide', 'Slide-on lid'],
        ].map(([v, label]) => ({ v, label, ops: v === 'sleeve' ? [] : [{ op: 'design_enclosure', asset: 'a1', architecture: v }] })),
      },
      {
        key: 'profile',
        label: 'Printer',
        choices: [
          { v: 'standard', label: 'Standard' },
          { v: 'fast', label: 'Fast' },
        ].map((c) => ({ ...c, s: { profile: c.v } })),
      },
    ],
  },
  'thermal-estimate': {
    kind: 'thermal',
    field: 'surface_temperature',
    options: [
      { key: 'power', label: 'Board heat', choices: [1, 2, 4].map((v) => ({ v, label: v + ' W', ops: power(v) })) },
      {
        key: 'vents',
        label: 'Vents',
        choices: [
          { v: 'open', label: 'Open' },
          { v: 'shut', label: 'Closed', ops: vents(false) },
        ],
      },
    ],
  },
  'thermal-3d': {
    kind: 'thermal3d',
    field: 'surface_temperature',
    options: [
      { key: 'power', label: 'Board heat', choices: [1, 2, 4].map((v) => ({ v, label: v + ' W', ops: power(v) })) },
      {
        key: 'vents',
        label: 'Vents',
        choices: [
          { v: 'open', label: 'Open' },
          { v: 'shut', label: 'Closed', ops: vents(false) },
        ],
      },
    ],
  },
  structural: {
    kind: 'structural',
    field: 'von_mises',
    options: [
      {
        key: 'dir',
        label: 'Lands on',
        choices: [
          ['-y', 'Its bottom'],
          ['-z', 'Its left side'],
          ['-x', 'Its front'],
        ].map(([v, label]) => ({
          v,
          label,
          ops: [{ op: 'set_condition', list: 'mounts', item: { id: 'base', kind: 'fixed', body: 'Shell', face: v } }],
          s: { preset: 'drop', preset_dir: v },
        })),
      },
      { key: 'h', label: 'From', choices: [1, 2].map((v) => ({ v, label: v + ' m', s: { drop_m: v } })) },
    ],
  },
  airflow: {
    verbose: true,
    kind: 'airflow',
    field: 'none',
    lines: true,
    ops0: (P) => P.features.filter((f) => f.type === 'slot').map((f) => ({ op: 'update_feature', id: f.id, set: { width: '5', length: '14' } })),
    options: [
      {
        key: 'dir',
        label: 'Breeze from',
        choices: [
          ['+y', 'Below'],
          ['+x', 'One end'],
          ['+z', 'The side'],
        ].map(([v, label]) => ({ v, label, s: { flow_dir: v } })),
      },
    ],
    s: { mode: 'forced', speed_ms: 1, detail: 'more', max_seconds: 120 },
  },
  fatigue: {
    verbose: true,
    before: ['structural'],
    kind: 'fatigue',
    field: 'fatigue_life_years',
    options: [
      {
        key: 'mat',
        label: 'Printed in',
        choices: [
          ['pla', 'PLA'],
          ['petg', 'PETG'],
        ].map(([v, label]) => ({ v, label, ops: ['Shell', 'Cap'].map((b) => ({ op: 'set_body_material', body: b, material: v })) })),
      },
      {
        key: 'g',
        label: 'Each knock',
        choices: [
          [2000, '2,000 g'],
          [3500, '3,500 g'],
          [5000, '5,000 g'],
        ].map(([v, label]) => ({
          v,
          label,
          ops: [
            {
              op: 'set_duty',
              duty: {
                preset: 'demo',
                placeholder: false,
                life: { years: 5, hours_per_day: 1, target_years: 5 },
                shots: { per_day: 100, total: 182500, peak_g: v, pulse_ms: 2 },
                vibration: {
                  preset: 'handheld',
                  psd: [
                    [10, 0.005],
                    [200, 0.005],
                    [2000, 0.0005],
                  ],
                  hours: 50,
                },
                temperature: { min_C: -10, max_C: 45, cycles_per_day: 1 },
                humidity: 'dry',
                safety_factor: 3,
              },
            },
          ],
        })),
      },
    ],
  },
  modal: {
    board: 3,
    verbose: true,
    item: ['xyz.mdhv.modal', 'modal'],
    options: [],
    splitLabel: 'Rings at',
    split: [1, 2, 3].map((k) => ({ v: String(k), label: 'mode ' + k, field: 'mode_shape_' + k })),
    ops: ['Shell', 'Cap'].map((b) => ({ op: 'set_body_material', body: b, material: 'petg' })),
    s: { quality: 'draft', modes: 4 },
    always: true,
  },
  shock: {
    board: 3,
    verbose: true,
    always: true,
    item: ['xyz.mdhv.shock', 'shock'],
    field: 'shock_stress_drop',
    options: [
      {
        key: 'h',
        label: 'Dropped from',
        choices: [
          [0.5, '0.5 m'],
          [1, '1 m'],
          [2, '2 m'],
        ].map(([v, label]) => ({ v, label, ops: [] })),
      },
      {
        key: 'on',
        label: 'Onto',
        choices: [
          ['concrete', 'Concrete'],
          ['hardwood', 'Wood'],
          ['carpet', 'Carpet'],
        ].map(([v, label]) => ({ v, label, ops: [] })),
      },
    ],
    ops: ['Shell', 'Cap'].map((b) => ({ op: 'set_body_material', body: b, material: 'petg' })),
    ops0: (P) =>
      [
        ['BOARD', 45],
        ['CAP_TALL', 5],
        ['HEADER', 8],
        ['ETH', 9],
        ['SOC', 4, 1000],
      ].map(([name, mass_g, limit]) => ({
        op: 'set_pcb_component',
        component: { ...P.pcb.components.find((c) => c.name === name), mass_g, ...(limit ? { shock_limit_g: limit } : {}) },
      })),
    last: ([h, on]) => [
      {
        op: 'set_duty',
        duty: {
          preset: 'demo',
          placeholder: false,
          life: { years: 5, hours_per_day: 1, target_years: 5 },
          shots: { per_day: 1, total: 1000, peak_g: 20, pulse_ms: 2 },
          drop: { height_m: +h, surface: on },
          vibration: {
            preset: 'handheld',
            psd: [
              [10, 0.005],
              [2000, 0.0005],
            ],
            hours: 50,
          },
          temperature: { min_C: -10, max_C: 45, cycles_per_day: 1 },
          humidity: 'dry',
          safety_factor: 1,
        },
      },
    ],
    s: { quality: 'draft', modes: 12 },
  },
  'component-library': {
    board: 2,
    brief: 'case for this board',
    options: [
      {
        key: 'type',
        label: 'The connector is',
        choices: [
          ['none', 'Not said', []],
          ['usb-c', 'USB-C', [{ op: 'set_part_type', part: 'USB_C', type: 'usb-c' }]],
        ].map(([v, label, ops]) => ({ v, label, ops: v === 'none' ? [{ op: 'set_part_type', part: 'USB_C', type: null }] : ops })),
      },
    ],
  },
  ...Object.fromEntries(
    [
      ['lichen', 'Lichen'],
      ['kiln', 'Kiln'],
      ['workshop', 'Workshop'],
    ].map(([id, name]) => [
      'style-' + id,
      {
        brief: process.env.BRIEF || 'case for this board',
        options: [
          {
            key: 'look',
            label: 'Look',
            choices: [
              { v: 'on', label: name, ops: [{ op: 'apply_style', pack: id }] },
              { v: 'off', label: 'Without', ops: [] },
            ],
          },
          {
            key: 'case',
            label: 'Case',
            choices: [
              ['clamshell', 'Two halves'],
              ['sleeve', 'Sleeve'],
            ].map(([v, label]) => ({ v, label, first: true, ops: v === 'sleeve' ? [] : [{ op: 'design_enclosure', asset: 'a1', architecture: v }] })),
          },
        ],
      },
    ]),
  ),
};
// packages with settings: merge the s objects of the chosen options into one ext_set
for (const [n, r] of Object.entries(RECIPES)) for (const o of r.options) for (const c of o.choices) if (c.s) c.settings = c.s;
