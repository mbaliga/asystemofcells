import { Router, CooldownRegistry, LatencyTracker, CHEAPEST_ORDER, handleChat, POLICIES } from './live/asom-core.js';
import { CATALOGUE as CAT } from './live/asom-catalogue.js';
/* One question through ASOM's real router and server path (asom-core.js, ported from its Kotlin). Only the outside world is made up: how fast each service is, and who is busy. */
export { POLICIES, CAT };
export const MS = { groq: 120, openrouter: 280, anthropic: 900, 'trainy-ai': 700 }, NAME = { groq: 'Groq', openrouter: 'OpenRouter', anthropic: 'Anthropic', 'trainy-ai': 'Trainy AI', 'webchat-only': 'WebChat Only' }, LOCAL = 'qwen3-1.7b';
export const APPS = [
  { pkg: 'com.asoc.ping', label: 'Ping', ask: 'Draft a short reply. The export button does nothing after the update.', out: 58 },
  { pkg: 'xyz.mdhv.fonebru', label: 'Fonebrew', ask: 'Why does this Gradle task fail? Explain it in two lines.', out: 92 },
  { pkg: 'xyz.mdhv.asom.sample', label: 'A sample app', ask: 'Say hello from the AI hotspot!', out: 21 }];
const PRICES = CAT.providers.filter((p) => p.programmaticAllowed).flatMap((p) => p.models.map((m) => ({ provider: p, modelId: m }))).sort(CHEAPEST_ORDER);
/** A place in the catalogue's own price order, never money. */
export const costPlace = (pid, m) => PRICES.findIndex((c) => c.provider.id === pid && c.modelId === m) + 1; export const COSTS = PRICES.length;
function world(o) {
  let now = 0; const latency = LatencyTracker(), cooldowns = CooldownRegistry({ clock: () => now }); latency.preload(MS); const hasKey = (id) => o.keys.has(id);
  const router = Router({ catalogue: CAT, hasKey, latency, cooldowns, hasLocalEngine: () => true, localModels: () => [LOCAL] });
  return { router, latency, cooldowns, hasKey, clock: () => now, tick: (ms) => { now += ms; } };
}
export function look(o) {
  const w = world(o); let plan = [], err = null; try { plan = w.router.plan({ model: o.word, noTrain: true }); } catch (e) { err = e; }
  const seen = []; plan.forEach((c) => { if (!seen.some((s) => s.provider.id === c.provider.id)) seen.push(c); });
  return { plan, err, order: seen.map((c) => ({ id: c.provider.id, name: c.isLocal ? 'This phone' : NAME[c.provider.id], model: c.modelId, local: c.isLocal, ms: MS[c.provider.id], cost: c.isLocal ? 0 : costPlace(c.provider.id, c.modelId), rank: w.router.rank(c.modelId) })),
    out: CAT.providers.filter((p) => !seen.some((c) => c.provider.id === p.id)).map((p) => ({ id: p.id, name: NAME[p.id], why: !p.programmaticAllowed ? 'not for apps' : p.trainsOnData ? 'trains on you' : !o.keys.has(p.id) ? 'no key' : 'not asked' })) };
}
export function send(o, { app = 0, word = o.word, revoked = false, paired = true } = {}) {
  const w = world(o), a = APPS[app], g = handleChat({ ...w, validate: () => revoked ? { revoked: true } : paired ? { pkg: a.pkg } : {} }, { token: 't', noTrain: true, body: { model: word, messages: [{ role: 'user', content: a.ask }], stream: true } });
  const R = { tries: [], rows: [], head: null, local: false, word, app }; let r = g.next();
  while (!r.done) {
    const e = r.value; let back;
    if (e.at === 'row') R.rows.push(e.record); else if (e.at === 'commit') R.head = e;
    else if (e.at === 'attempt') { const id = e.candidate.provider.id, busy = o.busy.has(id); back = !o.net ? { error: 599, retryable: true, ms: 9 } : busy ? { error: 503, retryable: true, ms: MS[id] } : { ms: MS[id], }; R.tries.push({ id, name: NAME[id], model: e.candidate.modelId, ok: !back.error, status: back.error || 200, ms: back.ms }); }
    else if (e.at === 'local') { R.local = true; back = { ms: 340 }; }
    else if (e.at === 'stream') back = { usage: { promptTokens: Math.max(1, Math.trunc(a.ask.length / 4)) + 9, completionTokens: a.out }, outChars: a.out * 4, ms: a.out * (R.local ? 62 : 11) };
    r = g.next(back);
  }
  R.status = r.value.status; R.error = R.head && R.head.error; R.row = R.rows[R.rows.length - 1]; return R;
}
