// SPDX-License-Identifier: AGPL-3.0-or-later
// The file a Bambu Lab printer takes: G-code inside a 3MF, laid out as OrcaSlicer writes "Export plate sliced file".
// Worked out from OrcaSlicer's bbs_3mf.cpp and from CubbySlicer's gcode3mf.ts (JoshTheDerf, AGPL-3.0).
import { zip, md5 } from './zip.js'
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]), X = '<?xml version="1.0" encoding="UTF-8"?>\n'
const list = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]), meta = (k, v) => `    <metadata key="${k}" value="${esc(v)}"/>\n`
const rels = (r) => `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n${r.map(([t, id, type]) => ` <Relationship Target="${t}" Id="${id}" Type="${type}"/>\n`).join('')}</Relationships>\n`
export const ORCA = '2.4.2', BBS = '02.06.00.51'
/** What the printer reads: { gcode: bytes, config, stats, names, modelId, filamentId, picture? (PNG bytes), small? } */
export async function gcode3mf({ gcode, config, stats, names, modelId, filamentId, picture, small }) {
  const head = new TextDecoder().decode(gcode.subarray(0, 65536)), ids = (/^; model label id: *([\d, ]+)/m.exec(head)?.[1] || '').split(',').map(Number).filter(Boolean)
  const type = list(config.filament_type)[0] || '', d = list(config.nozzle_diameter), first = /^; (?:estimated )?first layer (?:printing )?time[^=:]*[=:] *(?:(\d+)h)? *(?:(\d+)m)? *(?:([\d.]+)s)?/im.exec(new TextDecoder().decode(gcode.subarray(-65536)))
  const T = 'Metadata/plate_1', G = T + '.gcode', support = String(list(config.enable_support)[0]) === '1'
  const slice = `${X}<config>\n  <header>\n    <header_item key="X-BBL-Client-Type" value="slicer"/>\n    <header_item key="X-BBL-Client-Version" value="${BBS}"/>\n    <header_item key="OrcaSlicer-Version" value="${ORCA}"/>\n  </header>\n  <plate>\n`
    + meta('index', 1) + meta('extruder_type', d.map((_, i) => (list(config.extruder_type)[i] === 'Bowden' ? 1 : 0)).join(' ')) + meta('nozzle_volume_type', d.map(() => 0).join(' ')) + meta('printer_model_id', modelId) + meta('nozzle_diameters', d.join(',')) + meta('timelapse_type', 0)
    + meta('prediction', Math.trunc(stats.printTimeSec)) + meta('weight', stats.filamentG.reduce((a, b) => a + b, 0).toFixed(2)) + (first ? meta('first_layer_time', ((+first[1] || 0) * 3600 + (+first[2] || 0) * 60 + (+first[3] || 0)).toFixed(6)) : '')
    + meta('outside', false) + meta('support_used', support) + meta('label_object_enabled', ids.length > 0) + meta('enable_filament_dynamic_map', false) + meta('has_filament_switcher', false) + meta('filament_maps', '1')
    + names.map((n, i) => `    <object identify_id="${ids.length === names.length ? ids[i] : i + 1}" name="${esc(n)}" skipped="false" />\n`).join('')
    + `    <filament id="1" tray_info_idx="${esc(filamentId)}" type="${esc(type)}" color="${esc(list(config.filament_colour)[0] || '#FFFFFF')}" used_m="${(stats.filamentMm[0] / 1000).toFixed(2)}" used_g="${stats.filamentG[0].toFixed(2)}" group_id="0" nozzle_diameter="${(+d[0]).toFixed(2)}" volume_type="Standard"/>\n`
    + `    <nozzle id="0" extruder_id="1" nozzle_diameter="${d[0]}" volume_type="Standard"/>\n  </plate>\n</config>\n`
  const model = `${X}<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n <metadata name="Application">BambuStudio-${BBS}</metadata>\n <metadata name="OrcaSlicer">${ORCA}</metadata>\n <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n </resources>\n <build/>\n</model>\n`
  const settings = `${X}<config>\n  <plate>\n${meta('plater_id', 1)}${meta('plater_name', '')}${meta('locked', false)}${meta('gcode_file', G)}${picture ? meta('thumbnail_file', T + '.png') + meta('thumbnail_no_light_file', 'Metadata/plate_no_light_1.png') + meta('top_file', 'Metadata/top_1.png') : ''}  </plate>\n</config>\n`
  const types = [['rels', 'application/vnd.openxmlformats-package.relationships+xml'], ['model', 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml'], ['png', 'image/png'], ['gcode', 'text/x.gcode']]
  const P = 'http://schemas.bambulab.com/package/2021/'
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n${types.map(([e, t]) => ` <Default Extension="${e}" ContentType="${t}"/>\n`).join('')}</Types>\n`],
    ...(picture ? [[T + '.png', picture], [T + '_small.png', small || picture], ['Metadata/plate_no_light_1.png', picture], ['Metadata/top_1.png', picture]] : []),
    ['3D/3dmodel.model', model],
    ['Metadata/project_settings.config', JSON.stringify({ ...config, name: 'project_settings', from: 'project', version: BBS }, null, 4)],
    [G + '.md5', md5(gcode).toUpperCase()], [G, gcode],
    ['Metadata/_rels/model_settings.config.rels', rels([['/' + G, 'rel-1', P + 'gcode']])],
    ['Metadata/model_settings.config', settings], ['Metadata/slice_info.config', slice],
    ['Metadata/filament_sequence.json', '{"plate_1":{"nozzle_sequence":[],"optimal_assignment":[],"sequence":[]}}'],
    ['_rels/.rels', rels([['/3D/3dmodel.model', 'rel-1', 'http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel'], ...(picture ? [['/' + T + '.png', 'rel-2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail'], ['/' + T + '.png', 'rel-4', P + 'cover-thumbnail-middle'], ['/' + T + '_small.png', 'rel-5', P + 'cover-thumbnail-small']] : [])])],
  ])
}
