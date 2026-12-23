// SPDX-License-Identifier: AGPL-3.0-or-later
// OrcaSlicer's own presets, resolved in the browser: a printer with one nozzle, the qualities and filaments made for
// it, and the full settings the engine is given. Pure, apart from the loader passed in.
//
// A maker's file is { maker, machine, process, filament }, each { name: preset }, as print-profiles.py packs them. A
// preset names its parent in `inherits`; a filament's parent may be in OrcaSlicer's shared filament library.
const LIB = 'orcafilamentlibrary'
const SKIP = new Set(['inherits', 'instantiation', 'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition', 'filament_id', 'include', 'upward_compatible_machine', 'default_filament_profile', 'default_print_profile', 'alias'])
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const one = (v) => (Array.isArray(v) ? v[0] : v)

export class Presets {
  /** load(name) resolves to the parsed file for a maker's slug. */
  constructor(load) { this.load = load; this.files = new Map() }
  file(s) { if (!this.files.has(s)) { const p = this.load(s); this.files.set(s, p); p.catch(() => this.files.delete(s)) } return this.files.get(s) }

  /** The kit for one printer preset: { machine, qualities, filaments, defaults }. */
  async kit(maker, machineName) {
    const [own, lib] = await Promise.all([this.file(slug(maker)), this.file(LIB)])
    const get = (kind, name) => own[kind][name] || (kind === 'filament' ? lib.filament[name] : undefined)
    const cache = new Map()
    const full = (kind, name, depth = 0) => {
      const key = kind + '|' + name; if (cache.has(key)) return cache.get(key)
      const p = get(kind, name); if (!p || depth > 24) return null
      const parent = p.inherits && p.inherits !== name ? full(kind, p.inherits, depth + 1) : null
      if (p.inherits && !parent) return null
      const v = { ...parent, ...p, instantiation: p.instantiation }; cache.set(key, v); return v
    }
    const machine = full('machine', machineName); if (!machine) throw new Error(`No settings for ${machineName}.`)
    const fits = (v) => { const l = v.compatible_printers; if (l && l.length) return (Array.isArray(l) ? l : [l]).includes(machineName); return condition(v.compatible_printers_condition, machine) }
    const usable = (kind, from) => Object.keys(from[kind]).filter((n) => from[kind][n].instantiation === 'true').map((n) => [n, full(kind, n)]).filter(([, v]) => v && fits(v))
    const qualities = usable('process', own).map(([name, v]) => ({ name, label: name.replace(/\s*@.*$/, ''), layer: +one(v.layer_height), values: v })).filter((q) => q.layer > 0).sort((a, b) => a.layer - b.layer || a.name.localeCompare(b.name))
    const mine = usable('filament', own), said = new Set(mine.map(([n]) => bare(n)))
    const shared = lib === own ? [] : usable('filament', lib).filter(([n]) => !said.has(bare(n)))
    const filaments = [...mine, ...shared].map(([name, v]) => ({ name, label: bare(name), type: one(v.filament_type) || 'Other', values: v }))
    const wantQ = machine.default_print_profile, wantF = [].concat(machine.default_filament_profile || [])
    const defaults = { quality: qualities.find((q) => q.name === wantQ) || nearest(qualities, +one(machine.nozzle_diameter) / 2) || null, filament: filaments.find((f) => wantF.includes(f.name)) || filaments.find((f) => f.type === 'PLA') || filaments[0] || null }
    return { maker, name: machineName, machine, qualities, filaments, defaults }
  }
}
const bare = (n) => n.replace(/\s*@.*$/, '')
export const nearest = (qs, h) => qs.reduce((b, q) => (!b || Math.abs(q.layer - h) < Math.abs(b.layer - h) - 1e-6 ? q : b), null)

/** The few conditions OrcaSlicer's own presets use. Anything else counts as a match, as it does in OrcaSlicer. */
function condition(c, machine) {
  c = one(c); if (!c) return true
  return c.split(/\s+and\s+|&&/).every((t) => {
    const m = /^\s*\(?\s*(\w+)(?:\[0\])?\s*(==|!=|=~|!~|<=|>=|<|>)\s*(.+?)\s*\)?\s*$/.exec(t); if (!m) return true
    const v = String(one(machine[m[1]]) ?? ''), w = m[3].replace(/^["'/]|["'/]$/g, '')
    switch (m[2]) { case '==': return v === w || +v === +w; case '!=': return !(v === w || +v === +w); case '=~': return new RegExp(w.replace(/^\.\*|\.\*$/g, '')).test(v); case '!~': return !new RegExp(w.replace(/^\.\*|\.\*$/g, '')).test(v); case '<': return +v < +w; case '>': return +v > +w; case '<=': return +v <= +w; default: return +v >= +w }
  })
}

// ---- the plate surface, which sets the plate's temperature ----
export const SURFACES = { 'Cool Plate': 'cool_plate_temp', 'Textured Cool Plate': 'textured_cool_plate_temp', 'Engineering Plate': 'eng_plate_temp', 'High Temp Plate': 'hot_plate_temp', 'Textured PEI Plate': 'textured_plate_temp', 'Supertack Plate': 'supertack_plate_temp' }
const NUMBERED = ['', 'Cool Plate', 'Engineering Plate', 'High Temp Plate', 'Textured PEI Plate', 'Textured Cool Plate', 'Supertack Plate']
export function surfaceOf(kit, modelDefault) { for (const v of [one(kit.machine.default_bed_type), modelDefault]) { if (SURFACES[v]) return v; if (NUMBERED[+v]) return NUMBERED[+v] } return kit.maker === 'BBL' ? 'Textured PEI Plate' : 'High Temp Plate' }

/** What the presets say, in the page's own terms. */
export function starting(kit, quality, filament, surface) {
  const q = quality.values, f = filament ? filament.values : {}, bed = SURFACES[surface]
  const sup = String(one(q.enable_support)) === '1'
  return {
    layer: quality.layer, walls: +(one(q.wall_loops) ?? 2), infill: parseFloat(one(q.sparse_infill_density) ?? 15), pattern: one(q.sparse_infill_pattern) || 'grid',
    supports: !sup ? 'none' : /tree/.test(one(q.support_type) || '') ? 'tree' : 'auto', angle: +(one(q.support_threshold_angle) ?? 30),
    brim: one(q.brim_type) === 'no_brim' ? 0 : one(q.brim_type) === 'outer_only' ? +one(q.brim_width) : 'auto',
    temp: +(one(f.nozzle_temperature) ?? 200), bed: +(one(f[bed]) ?? one(f.hot_plate_temp) ?? 0), density: +(one(f.filament_density) ?? 1.24),
  }
}

/** Everything the engine needs for a slice: the three presets, then only what the person changed. */
export function config(kit, quality, filament, surface, own, colour) {
  const out = {}
  for (const p of [kit.machine, quality.values, filament ? filament.values : {}]) for (const [k, v] of Object.entries(p)) if (!SKIP.has(k) && v != null) out[k] = v
  const has = (k) => own[k] !== undefined
  if (has('layer')) out.layer_height = String(own.layer)
  if (has('walls')) out.wall_loops = String(own.walls)
  if (has('infill')) out.sparse_infill_density = `${own.infill}%`
  if (has('pattern')) out.sparse_infill_pattern = own.pattern
  if (has('supports')) { out.enable_support = own.supports === 'none' ? '0' : '1'; if (own.supports !== 'none') { out.support_type = own.supports === 'tree' ? 'tree(auto)' : 'normal(auto)'; out.support_style = 'default' } }
  if (has('angle')) out.support_threshold_angle = String(own.angle)
  if (has('brim')) { out.brim_type = own.brim === 'auto' ? 'auto_brim' : own.brim > 0 ? 'outer_only' : 'no_brim'; if (own.brim > 0) out.brim_width = String(own.brim) }
  const bed = SURFACES[surface]
  if (has('temp')) { const gap = +(one(out.nozzle_temperature_initial_layer) ?? 0) - +(one(out.nozzle_temperature) ?? 0); out.nozzle_temperature = [String(own.temp)]; out.nozzle_temperature_initial_layer = [String(own.temp + (Number.isFinite(gap) ? gap : 0))] }
  if (has('bed')) { out[bed] = [String(own.bed)]; out[bed + '_initial_layer'] = [String(own.bed)] }
  // OrcaSlicer won't slice with relative extrusion unless the extruder is zeroed at every layer. Five printers' presets
  // forget to, so do what its message asks for.
  const zero = (k) => /^[^;\n]*G92\s+E0/im.test(String(out[k] ?? ''))
  if (kit.maker !== 'BBL' && String(one(out.use_relative_e_distances) ?? '1') !== '0' && !zero('layer_change_gcode') && !zero('before_layer_change_gcode')) out.layer_change_gcode = `G92 E0\n${one(out.layer_change_gcode) ?? ''}`.trim()
  out.curr_bed_type = surface
  out.filament_colour = [colour || '#eceef0']
  out.printer_settings_id = kit.name; out.print_settings_id = quality.name; out.filament_settings_id = [filament ? filament.name : '']
  return out
}
export const filamentId = (f) => one(f?.values?.filament_id) || ''
