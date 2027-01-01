// What each demonstration says beside the model. The numbers and the check results are the app's own; only their order and length are chosen here.
const num = (v, id) => {
  const r = (v.rows || []).find((x) => x.metric === id);
  return r ? r.value : null;
};
const n1 = (x, d = 0) => (x == null ? '' : x.toFixed(d));
const checks = (v) =>
  (Array.isArray(v.card) ? v.card : []).map((c) => [
    c.label.replace(/ \((estimate|typical sizes|typical)\)$/, ''),
    c.detail
      .split('; ')[0]
      .replace(/ \(outer box centre, a rule of thumb\)/, '')
      .replace(/^(DIN rail clip|Strain relief|Wall mount ears): /, '')
      .replace(/^(exit|feet) auto: /i, '')
      .replace(/^./, (x) => x.toUpperCase()),
    c.pass,
  ]);
const mount = { say: (v) => (checks(v).length ? { rows: checks(v) } : { say: 'The case as it was. Take a mount off and nothing of it stays behind.' }) };
const level = (v, ok) => ok;
const temp = { range: [25, 85], scale: () => ({ lo: '25 °C', hi: '85 °C', label: 'Temperature of the case' }) };
export const SAY = {
  'desk-stand': mount,
  'wall-mount': mount,
  'din-rail': mount,
  'strain-relief': mount,
  'battery-bay': mount,
  'print-cost': {
    range: [0, 90],
    scale: () => ({ lo: '0°', hi: '90°', label: 'Lean over open air. Past 45° it needs supports' }),
    say: (v) => ({
      say: v.say,
      rows: [
        ['Filament', `${n1(num(v, 'filament_g'), 1)} g`],
        ['Of that, supports', `${n1(num(v, 'support_g') ?? num(v, 'filament_supports'), 1)} g`],
        ['Time on the printer', `${n1(num(v, 'print_time'), 1)} h`],
        ['Cost, with 5 % for failed prints', `${n1(num(v, 'print_cost'), 2)} EUR`],
      ],
    }),
  },
  'thermal-estimate': {
    ...temp,
    range: [25, 60],
    scale: () => ({ lo: '25 °C', hi: '60 °C or more', label: 'Outside of the case' }),
    say: (v) => ({
      say: v.say.replace(/ Assuming.*$/, ''),
      rows: [
        ['Board', `${n1(num(v, 'board_temp'))} °C`, num(v, 'board_temp') <= 85],
        ['Air inside', `${n1(num(v, 'internal_air_temp'))} °C`],
        ['Outside of the case', `${n1(num(v, 'max_outer_surface_temp'))} °C`, num(v, 'max_outer_surface_temp') <= 48],
      ],
    }),
  },
  'thermal-3d': {
    range: [25, 90],
    scale: () => ({ lo: '25 °C', hi: '90 °C', label: 'Outside of the case' }),
    say: (v) => ({
      say: v.say.replace(/ Assuming.*$/, ''),
      rows: [
        ['Hottest point', `${n1(num(v, 'max_temp'))} °C`, num(v, 'max_temp') <= 85],
        ['Outside of the case', `${n1(num(v, 'max_outer_surface_temp'))} °C`, num(v, 'max_outer_surface_temp') <= 48],
        ['Heat out through the vents', `${n1((100 * num(v, 'heat_through_vents')) / num(v, 'total_heat'))} %`],
      ],
    }),
  },
  airflow: {
    paths: true,
    around: 9,
    fast: 1.5,
    scale: () => ({ lo: '0', hi: '1.5 m/s', label: 'Air speed' }),
    say: (v) => ({
      say: v.say.replace(/^NOT CONVERGED\. /, 'Not settled yet. ').replace(/ Not converged:.*$/, ''),
      rows: [
        ['Air through the vents', `${n1(1000 * num(v, 'through_flow'), 1)} ml a second`],
        [
          'Vents with air moving through them',
          String(
            (v.rows || [])
              .filter((r) => /^vent_\d+_(in|out)$/.test(r.metric))
              .reduce((m, r) => {
                const k = r.metric.split('_')[1];
                m.set(k, Math.max(m.get(k) || 0, r.value));
                return m;
              }, new Map()).size,
          ),
        ],
        ['Still air inside', `${n1(100 * num(v, 'dead_zone_fraction'))} %`],
        ['Settled before the time ran out', num(v, 'converged') ? 'Yes' : 'No', !!num(v, 'converged')],
      ],
    }),
  },
  structural: {
    mark: ['Highest stress here', true],
    range: [0, 8],
    scale: () => ({ lo: '0', hi: '8 MPa or more', label: 'Stress' }),
    say: (v) => ({
      say: v.say,
      rows: [
        ['Lowest safety factor', n1(num(v, 'min_safety_factor'), 1), num(v, 'min_safety_factor') >= 2],
        ['Largest movement', `${n1(num(v, 'max_displacement'), 2)} mm`, num(v, 'max_displacement') <= 1],
        ['Highest stress', `${n1(num(v, 'max_von_mises'), 1)} MPa`],
      ],
    }),
  },
  'component-library': {
    say: (v) =>
      v.k === 'none'
        ? {
            say: 'The opening fits the socket on the board.',
            rows: [
              ['Opening', '9.6 by 3.8 mm'],
              ['A plug, 12.35 by 6.5 mm', 'Hits the wall', false],
            ],
          }
        : {
            say: 'The opening fits the plug, with room to spare.',
            rows: [
              ['Opening', '13 by 7.2 mm'],
              ['A plug, 12.35 by 6.5 mm', 'Goes through', true],
              ['Plug can go all the way in', 'Nothing in its way for 12 mm', true],
            ],
          },
  },
  modal: {
    labels: { 1: '3,880 Hz', 2: '3,970 Hz', 3: '4,520 Hz' },
    range: [0, 1],
    scale: () => ({ lo: 'Still', hi: 'Moves most', label: '' }),
    say: (v) => {
      const k = v.k,
        f = num(v, `mode_${k}_frequency`),
        m = ['x', 'y', 'z'].map((a) => num(v, `mode_${k}_eff_mass_${a}`) || 0);
      return {
        say:
          [
            'The top panel flexes most, at the vents.',
            'The case sways from side to side above its base.',
            'The top panel ripples, and hardly any weight moves with it.',
          ][k - 1] || `This one rings at about ${Math.round(f / 10) * 10} Hz.`,
        rows: [
          [
            'Share of the weight that moves',
            Math.max(...m) < 0.01
              ? 'Under 1 %'
              : `${n1(100 * Math.max(...m))} %, ${['along the case', 'up and down', 'side to side'][m.indexOf(Math.max(...m))]}`,
          ],
        ],
      };
    },
  },
  fatigue: {
    mark: ['Weakest here', false],
    map: (y) => Math.log10(y),
    range: [0.3, 50],
    scale: () => ({ lo: '4 months', hi: '50 years or more', label: 'Life' }),
    say: (v) => {
      const y = num(v, 'life_years_min'),
        g = +v.k.split('|')[1];
      return {
        say: y >= 5 ? 'Likely to last its five years.' : 'At risk: the cap is likely to crack within months.',
        rows: [
          ['Weakest place lasts', y >= 50 ? '50 years or more' : y >= 1 ? `About ${Math.round(y)} years` : `About ${Math.round(y * 12)} months`, y >= 5],
          ['Wanted', '5 years'],
          ['Knocks', `100 a day at ${g.toLocaleString('en')} g`],
        ],
      };
    },
  },
  'joint-creep': {
    say: (v) => {
      const min = (k) => Math.min(num(v, `CAP1.${k}`), num(v, `CAP2.${k}`)),
        end = min('preload_end_of_life_min'),
        need = num(v, 'CAP1.required_clamp'),
        b = v.card.map((c) => /bears on \w+ at (\d+) MPa; (\d+) MPa/.exec(c.detail)).find(Boolean);
      return {
        say:
          end >= need
            ? 'The screws keep their grip, but their heads press too hard.'
            : end > 0
              ? 'The screws go loose within five years.'
              : 'The joint opens within five years.',
        rows: [
          ['Grip when new, at the least', `${n1(min('preload_min'), 0)} N`],
          ['Grip after five years', `${end > 0 ? `${n1(end, 0)} N` : 'None'}, ${n1(need, 0)} N needed`, end >= need],
          ...(b ? [['Under the screw head', `${b[1]} MPa, ${b[2]} at most`, false]] : []),
        ],
      };
    },
  },
  shock: {
    range: [0, 0.9],
    scale: () => ({ lo: '0', hi: '0.9 MPa', label: 'Stress, at the least' }),
    say: (v) => {
      const g = num(v, 'shock_drop_peak_g'),
        chip = num(v, 'part_accel_drop.SOC'),
        r = (x) => (Math.round(x / 10) * 10).toLocaleString('en'),
        ok = chip <= 1000,
        whole = num(v, 'shock_drop_mass_capture') >= 0.8; // below this the app will not say whether the case holds: the real stress is higher than the one it found
      return {
        say: ok ? `The chip stays under the shock it is rated for.${whole ? '' : ' Ask Strength whether the case holds.'}` : 'The knock is harder than the chip is rated for.',
        rows: [
          ['The case takes', `${r(g)} g`],
          ['The chip takes', `${r(chip)} g, rated for 1,000 g`, ok],
          whole
            ? ['Case safety factor', n1(num(v, 'shock_drop_safety_factor'), 0), num(v, 'shock_drop_safety_factor') >= 2]
            : ['Stress in the case', `At least ${n1(num(v, 'shock_drop_stress_peak'), 2)} MPa`],
        ],
      };
    },
  },
  'style-lichen': { say: (v) => ({ say: v.k.startsWith('on') ? 'Small shallow cells, softer corners, pale green.' : 'The same case without a style pack.' }) },
  'style-kiln': { say: (v) => ({ say: v.k.startsWith('on') ? 'Plain walls, full round corners, deep terracotta.' : 'The same case without a style pack.' }) },
  'style-workshop': { say: (v) => ({ say: v.k.startsWith('on') ? 'Deep cells, tighter corners, safety orange.' : 'The same case without a style pack.' }) },
};
