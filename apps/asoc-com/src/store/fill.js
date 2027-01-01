/** Fills a template the way the app does: {{typed}}, {{config.key}}, {{param.key}}, and sections {{#config.key=value}}…{{/config.key=value}}. */
export function fill(t, ctx) {
  const on = (key, want) => { const v = ctx.config[key]; return want === undefined ? !!v && v !== 'false' : String(v) === want }
  let out = t, was
  do { was = out; out = out.replace(/\{\{([#^])config\.([A-Za-z0-9_]+)(?:=([A-Za-z0-9_-]+))?\}\}((?:(?!\{\{[#^]config\.)[\s\S])*?)\{\{\/config\.\2(?:=\3)?\}\}/g, (_, kind, key, want, body) => (on(key, want) === (kind === '#') ? body : '')) } while (out !== was)
  // an option may itself be a template, such as a file name
  const get = (k) => (k.startsWith('config.') ? simple(String(ctx.config[k.slice(7)] ?? '')) : k.startsWith('param.') ? simple(String(ctx.params?.[k.slice(6)] ?? '')) : ctx.vars[k] ?? '')
  const simple = (s) => s.replace(/\{\{\s*(title|date|time|datetime)\s*\}\}/g, (_, k) => ctx.vars[k])
  return out.replace(/\{\{\s*([^{}#^/][^{}]*?)\s*\}\}/g, (_, k) => get(k))
}
