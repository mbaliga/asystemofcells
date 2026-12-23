// The tools on asoc.tools, grouped. Only free things live here (owner, 2026-12-22): paid apps and tools, such as
// Alloy Forge, stay on the house.
// Lines are short on purpose: what it does, in one breath. The longer word on
// each tool lives behind its page's ⓘ. `app` names the house product page a tool belongs to, linked both ways.
import { L } from './site.js'

export const GROUPS = [
  {
    key: 'files', name: 'Files',
    tools: [
      { id: 'tools.viewer', name: 'File viewer', line: 'Open a file your device cannot, and save a small change.', marks: ['on device'] },
    ],
  },
  {
    key: 'read', name: 'Read',
    tools: [
      { id: 'tools.nooz', name: 'Nooz reader', line: 'The feeds you choose, in one quiet column.', marks: ['no account'], app: 'nooz', appName: 'Nooz' },
    ],
  },
  {
    key: 'make', name: 'Make',
    tools: [
      { id: 'tools.texture', name: 'Texture and background', line: 'Grainy gradients and mesh fills, at full resolution.', marks: ['on device'] },
      { id: 'tools.cells', name: 'Cells and logo', line: 'The cell motif this house is drawn with, for marks and patterns.', marks: ['on device'] },
      { id: 'tools.typewright', name: 'Typewright', line: 'Draw each letter, download a font you can install.', marks: ['desktop', 'on device'], app: 'typewright', appName: 'Typewright' },
    ],
  },
  {
    key: 'print', name: 'Print',
    tools: [
      { id: 'tools.plate', name: 'Plate', line: 'A model on the A1 mini plate, with its weight and print time.', marks: ['on device'], app: 'alloy', appName: 'Alloy' },
    ],
  },
  {
    key: 'architects', name: 'For architects',
    tools: [
      { id: 'tools.massing', name: 'Massing and heat', line: 'Place a mass and see the sun on it, the heat that gets in and the cooling it needs.', marks: ['on device'] },
      { id: 'tools.sun', name: 'Sun path and shadows', line: 'Drag the sun through the day or the year and watch the shadows move.', marks: ['on device'] },
      { id: 'tools.wind', name: 'Wind', line: 'Ten years of wind for twenty cities. Turn your plan until the air crosses it.', marks: ['on device'] },
      { id: 'tools.tropical', name: 'Tropical tables', line: 'A year of climate, what it asks of a building, and the shade a window needs.', marks: ['on device'] },
      { id: 'tools.vaastu', name: 'Vastu grid', line: 'Paint rooms onto the mandala and see what the tradition places where.', marks: ['on device'] },
    ],
  },
]

export const ALL = GROUPS.flatMap((g) => g.tools.map((t) => ({ ...t, group: g.key, href: L(t.id) })))
