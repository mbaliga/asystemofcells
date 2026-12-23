// Reads the sliced G-code off the main thread.
import { parseGcode, statedTime } from './gcode.js'
self.onmessage = (e) => {
  try {
    const text = typeof e.data.gcode === 'string' ? e.data.gcode : new TextDecoder().decode(e.data.gcode)
    const p = parseGcode(text, e.data); p.time = statedTime(text)
    self.postMessage({ id: e.data.id, path: p }, [p.seg.buffer, p.travel.buffer])
  } catch (err) { self.postMessage({ id: e.data.id, error: String(err && err.message || err) }) }
}
