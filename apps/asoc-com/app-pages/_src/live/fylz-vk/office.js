// Copied from the site's file viewer (apps/asoc-com/src/scripts/viewer/office.js, asoc.tools branch). Change it there first.
// Spreadsheets and slides inside OOXML / OpenDocument zips: what they say, as tables and text.
const unent = (s) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (m, g) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[g.toLowerCase()] ?? (g[1] === 'x' || g[1] === 'X' ? String.fromCodePoint(parseInt(g.slice(2), 16)) : String.fromCodePoint(parseInt(g.slice(1), 10)))))

/** Shared strings of an xlsx (xl/sharedStrings.xml). */
export function xlsxStrings(xml) {
  const out = []
  for (const si of xml.match(/<si\b[\s\S]*?<\/si>/g) || []) out.push(unent((si.match(/<t\b[^>]*>([\s\S]*?)<\/t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '')).join('')))
  return out
}
const colIdx = (ref) => { let n = 0; for (const c of ref.replace(/\d+/g, '')) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1 }

/** One worksheet as rows of strings, at most maxRows rows and 60 columns. */
export function xlsxSheet(xml, shared = [], maxRows = 500) {
  const rows = []
  for (const r of xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
    if (rows.length >= maxRows) break
    const row = []
    for (const c of r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
      const ref = (/\br="([A-Z]+)\d+"/.exec(c) || [])[1]
      const t = (/\bt="(\w+)"/.exec(c) || [])[1]
      const v = (/<v>([\s\S]*?)<\/v>/.exec(c) || [])[1]
      const is = (/<is>([\s\S]*?)<\/is>/.exec(c) || [])[1]
      let val = v == null ? '' : unent(v)
      if (t === 's') val = shared[+v] ?? ''
      else if (t === 'inlineStr' && is) val = unent(is.replace(/<[^>]+>/g, ''))
      const i = ref ? colIdx(ref) : row.length
      if (i < 60) row[i] = val
    }
    rows.push(Array.from(row, (x) => x ?? ''))
  }
  return rows
}

/** Sheet names and their part paths, from xl/workbook.xml and its rels. */
export function xlsxSheets(workbook, rels) {
  const target = {}
  for (const m of rels.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g)) target[m[1]] = m[2]
  for (const m of rels.matchAll(/<Relationship\b[^>]*\bTarget="([^"]+)"[^>]*\bId="([^"]+)"/g)) target[m[2]] = m[1]
  return [...workbook.matchAll(/<sheet\b[^>]*\bname="([^"]*)"[^>]*\br:id="([^"]+)"/g)].map((m) => ({ name: unent(m[1]), path: 'xl/' + (target[m[2]] || '').replace(/^\/?xl\//, '').replace(/^\//, '') }))
}

/** Text of one pptx slide (ppt/slides/slideN.xml), paragraph per line. */
export function slideText(xml) {
  return (xml.match(/<a:p\b[\s\S]*?<\/a:p>/g) || []).map((p) => unent((p.match(/<a:t>([\s\S]*?)<\/a:t>/g) || []).map((t) => t.replace(/<[^>]+>/g, '')).join(''))).filter(Boolean).join('\n')
}

/** All visible text of an OpenDocument content.xml (odt, ods, odp), paragraph per line. */
export function odfText(xml) {
  return (xml.match(/<text:(?:p|h)\b[^>]*>[\s\S]*?<\/text:(?:p|h)>/g) || []).map((p) => unent(p.replace(/<text:tab\s*\/>/g, '\t').replace(/<text:line-break\s*\/>/g, '\n').replace(/<[^>]+>/g, ''))).join('\n')
}
