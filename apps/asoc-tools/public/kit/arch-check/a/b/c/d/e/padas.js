// padas.js: where the 32 entrance padas fall on a plan whose north may point any way. No DOM.
const SIDES = ['N', 'E', 'S', 'W']
const mod = (a, n) => ((a % n) + n) % n
/** Quarter turns from the plan's top to the side nearest true north. */
export const quarter = (north) => mod(Math.round(north / 90), 4)
/** The edge cell of pada `index` (1 to 8) on true side `side`, as { row, col, face } where face is the plan side the
 *  door opens through: 0 top, 1 right, 2 foot, 3 left. Each side starts at its own corner and runs clockwise. */
export function edgeCell(side, index, north = 0) {
  const face = mod(SIDES.indexOf(side) + quarter(north), 4), i = index - 1
  const [row, col] = [[0, i], [i, 8], [8, 8 - i], [8 - i, 0]][face]
  return { row, col, face }
}
export const EDGE = SIDES.flatMap((side) => Array.from({ length: 8 }, (_, i) => ({ side, index: i + 1 })))
