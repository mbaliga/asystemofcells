// mandala.js: reads the tradition's tables for one room in one cell. Two tables speak about each cell, the eight
// directions and the finer ring of sixteen. Where they disagree this says so instead of choosing. No DOM.
import { zoneOf } from '../../../../asoc-com/src/scripts/arch/vaastu.js'
const ALSO = { 'water storage': ['water storage', 'water tank', 'water source', 'water body', 'water'], 'open court': ['open court', 'open space', 'open'], 'master bedroom': ['master bedroom', 'bedroom'] }
const C16 = { N: 'north', NNE: 'north-north-east', NE: 'north-east', ENE: 'east-north-east', E: 'east', ESE: 'east-south-east', SE: 'south-east', SSE: 'south-south-east', S: 'south', SSW: 'south-south-west', SW: 'south-west', WSW: 'west-south-west', W: 'west', WNW: 'west-north-west', NW: 'north-west', NNW: 'north-north-west' }
/** Does a table's entry speak of this room? Gives its qualifier ('secondary', or '' for none), or null. "bath (not
 *  toilet)" is no word for a toilet, and a master bedroom's rule is not every bedroom's. */
export function speaks(entry, room) { const m = /^([^(]+?)\s*(?:\((.*)\))?$/.exec(entry.toLowerCase()), q = m[2] || ''; return (ALSO[room] || [room]).includes(m[1]) && !/\bnot\b/.test(q) ? q : null }
function verdict(z, room) { if (!z) return { v: 'neutral' }; for (const [v, k] of [['avoided', 'avoid'], ['recommended', 'recommend']]) for (const e of z[k] || []) { const q = speaks(e, room); if (q != null) return { v, q } } return { v: 'neutral' } }
export function read(room, r, c, north = 0) {
  const z = zoneOf(r, c, north), a = verdict(z.zone8, room), b = verdict(z.zone16, room), mid = z.id8 === 'center', name = z.zone8.name, whole = mid ? `the ${name}` : `${name}, the ${C16[z.id8]}`, part = `the ${C16[z.id16] || ''} of ${name}`
  const v = a.v === b.v || b.v === 'neutral' ? a.v : a.v === 'neutral' ? b.v : 'mixed', from8 = a.v !== 'neutral', q = (from8 ? a : b).q, where = from8 ? whole : part, what = q && q !== 'couple' ? `${room} (${q})` : room, there = (from8 ? z.zone8 : z.zone16)?.recommend?.slice(0, 3).join(', ')
  const text = v === 'recommended' ? `The tradition places ${what} in ${where}.` : v === 'avoided' ? `The tradition keeps ${what} out of ${where}. It places ${there} there.` : v === 'mixed' ? `The tables differ on ${room} in ${part}: the eight directions ${a.v === 'recommended' ? 'place it there' : 'keep it out'}, the ring of sixteen ${b.v === 'recommended' ? 'places it there' : 'keeps it out'}.` : `The tradition says nothing particular about ${room} in ${whole}.`
  return { v, text, zone: z }
}
