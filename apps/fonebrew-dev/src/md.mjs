// The little Markdown the documents use: headings, paragraphs, lists, tables, code, links.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const id = (t) => t.toLowerCase().replace(/`/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function html(src, { schema }) {
  const heads = [], out = [], lines = src.replace(/<!--[\s\S]*?-->/g, '').split('\n'); let i = 0;
  const link = (h) => (/^https:/.test(h) || h.startsWith('#') ? h : /\.(schema\.json|theme\.json)$/.test(h) ? schema + h.split('/').pop() : h.endsWith('example.run.jsonl') ? schema.replace('schemas/', 'samples/') + 'example.run.jsonl' : 'https://github.com/mbaliga/android-ide-core');
  const inline = (s) => { const keep = []; const hold = (h) => `\u0001${keep.push(h) - 1}\u0001`; return esc(s).replace(/`([^`]+)`/g, (_, c) => hold(`<code>${c}</code>`)).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => hold('<a href="' + link(h) + '">') + t + hold('</a>')).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\u0001(\d+)\u0001/g, (_, n) => keep[n]); };
  const row = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => inline(c.trim().replace(/\\\|/g, '|')));
  while (i < lines.length) {
    const l = lines[i]; let m;
    if (!l.trim()) i++;
    else if ((m = /^```(\w*)/.exec(l))) { const c = []; for (i++; i < lines.length && !lines[i].startsWith('```'); i++) c.push(lines[i]); i++; out.push(`<pre tabindex="0" data-language="${m[1] || 'text'}"><code>${c.map((t) => `<span class="line">${esc(t)}</span>`).join('\n')}</code></pre>`); }
    else if ((m = /^(#+) (.*)/.exec(l))) { const k = id(m[2]); if (m[1].length === 2) heads.push([k, inline(m[2])]); out.push(`<h${m[1].length} id="${k}">${inline(m[2])}</h${m[1].length}>`); i++; }
    else if (l.startsWith('|')) { const head = row(l), body = []; for (i += 2; lines[i]?.startsWith('|'); i++) body.push(row(lines[i])); out.push(`<div class="wide" tabindex="0"><table>${head.some(Boolean) ? `<thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${body.map((r) => `<tr>${r.map((c, n) => (n ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`); }
    else if (/^[-*] /.test(l)) { const it = []; while (i < lines.length && (/^[-*] /.test(lines[i]) || /^ {2,}\S/.test(lines[i]))) { if (/^[-*] /.test(lines[i])) it.push(lines[i].slice(2)); else it[it.length - 1] += ' ' + lines[i].trim(); i++; } out.push(`<ul>${it.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`); }
    else { const p = []; while (i < lines.length && lines[i].trim() && !/^(#|\||```|[-*] )/.test(lines[i])) p.push(lines[i++].trim()); out.push(`<p>${inline(p.join(' '))}</p>`); }
  }
  return { html: out.join('\n'), heads };
}
