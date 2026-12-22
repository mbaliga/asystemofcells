/* ASOM's own rules, translated from Kotlin.
   core/routing: Router, CooldownRegistry, LatencyTracker. core/contract: RouteRecord, AsomErrorCode, Policy, AsomHeaders.
   server: RoutePipeline.execute and AsomServer.handleChatLike (streaming path), util/Tokens. */

export const POLICIES = ['auto', 'cheapest', 'fastest', 'best-reasoning', 'local-only'];
const fromWire = (v) => (POLICIES.includes(v) ? v : null);
export const CODES = { NOT_PAIRED: 401, TOKEN_REVOKED: 401, NO_PROVIDER_KEY: 503, MODEL_UNKNOWN: 404, ALL_PROVIDERS_COOLING: 503, LOCAL_ENGINE_ABSENT: 501, CONTEXT_OVERFLOW: 400, MODEL_OOM: 503 };
export class AsomException extends Error { constructor(code, message) { super(message); this.code = code; this.httpStatus = CODES[code]; } }

export function CooldownRegistry({ clock = Date.now, baseMs = 30000, capMs = 900000 } = {}) {
  const st = new Map();
  const until = (id) => { const s = st.get(id); return s && s.until > clock() ? s.until : null; };
  return {
    isCooling: (id) => until(id) !== null, coolingUntil: until,
    recordFailure(id) { const f = (st.get(id)?.failures ?? 0) + 1, back = f - 1 >= 30 ? capMs : Math.min(capMs, baseMs * 2 ** (f - 1)); st.set(id, { failures: f, until: clock() + back }); },
    recordSuccess(id) { st.delete(id); },
  };
}

export function LatencyTracker({ alpha = .3 } = {}) {
  const v = new Map();
  return { record(id, ms) { v.set(id, v.has(id) ? alpha * ms + (1 - alpha) * v.get(id) : ms); }, ewma: (id) => v.get(id), preload(o) { Object.entries(o).forEach(([k, x]) => v.set(k, x)); } };
}

const by = (...ks) => (a, b) => { for (const k of ks) { const x = k(a), y = k(b); if (x < y) return -1; if (x > y) return 1; } return 0; };
const LOCAL = { id: 'local', displayName: 'On-device engine', pricing: {}, models: [] };
export const localCandidate = (modelId) => ({ provider: LOCAL, modelId, isLocal: true });
export const blendedPrice = (c) => { const p = c.provider.pricing[c.modelId]; return p ? p.inPerMTok + p.outPerMTok : Number.MAX_VALUE; };
export const CHEAPEST_ORDER = by(blendedPrice, (c) => c.provider.id, (c) => c.modelId);
const isKey = (c) => c.provider.id + '\n' + c.modelId;

export function Router({ catalogue, hasKey, latency, cooldowns, defaultPolicy = 'auto', hasLocalEngine = () => false, localModels = () => [], localDefault, autoBandFactor = 2 }) {
  const dflt = localDefault || (() => localModels()[0] ?? null);
  const serves = (p, m) => p.models.includes(m);
  const rank = (id) => catalogue.models.find((m) => m.id === id)?.rank ?? Number.MAX_SAFE_INTEGER;
  const autoOrder = (cs) => {
    const known = cs.map((c) => latency.ewma(c.provider.id)).filter((x) => x !== undefined);
    if (!known.length) return [...cs].sort(CHEAPEST_ORDER);
    const best = Math.min(...known), inBand = (c) => (latency.ewma(c.provider.id) ?? best) <= best * autoBandFactor;
    return [...cs.filter(inBand).sort(CHEAPEST_ORDER), ...cs.filter((c) => !inBand(c)).sort(CHEAPEST_ORDER)];
  };
  const order = (policy, cs) => policy === 'cheapest' ? [...cs].sort(CHEAPEST_ORDER)
    : policy === 'fastest' ? [...cs].sort((a, b) => by((c) => latency.ewma(c.provider.id) ?? Number.MAX_VALUE)(a, b) || CHEAPEST_ORDER(a, b))
      : policy === 'best-reasoning' ? [...cs].sort((a, b) => by((c) => rank(c.modelId))(a, b) || CHEAPEST_ORDER(a, b))
        : autoOrder(cs);
  return {
    rank,
    plan({ model, policyHeader = null, fallback = [], noTrain = false }) {
      const virtual = fromWire(model), policy = virtual ?? policyHeader ?? defaultPolicy;
      if (policy === 'local-only') {
        if (!hasLocalEngine()) throw new AsomException('LOCAL_ENGINE_ABSENT', "no local engine present; 'local-only' cannot be served");
        const installed = localModels(), target = virtual ? dflt() : installed.includes(model) ? model : null;
        if (target == null || !installed.includes(target)) throw new AsomException('MODEL_UNKNOWN', 'model not installed locally');
        return [localCandidate(target)];
      }
      if (!virtual && hasLocalEngine() && localModels().includes(model) && !catalogue.providers.some((p) => hasKey(p.id) && serves(p, model))) return [localCandidate(model)];
      let universe;
      if (virtual) universe = catalogue.providers.flatMap((p) => p.models.map((m) => ({ provider: p, modelId: m })));
      else {
        universe = catalogue.providers.filter((p) => serves(p, model)).map((p) => ({ provider: p, modelId: model }));
        if (!universe.length) throw new AsomException('MODEL_UNKNOWN', `model '${model}' is not served by any catalogue provider`);
      }
      const filtered = universe.filter((c) => c.provider.programmaticAllowed && hasKey(c.provider.id) && !(noTrain && c.provider.trainsOnData));
      if (!filtered.length) throw new AsomException('NO_PROVIDER_KEY', `no usable provider for '${model}' (need: stored key, programmatic access${noTrain ? ', no-train' : ''})`);
      let ordered;
      if (fallback.length) {
        ordered = fallback.flatMap((id) => filtered.filter((c) => c.provider.id === id).sort(CHEAPEST_ORDER));
        if (!ordered.length) throw new AsomException('NO_PROVIDER_KEY', `no provider in X-Asom-Fallback list [${fallback.join(', ')}] is usable for '${model}'`);
      } else ordered = order(policy, filtered);
      const seen = new Set(), attemptable = ordered.filter((c) => !seen.has(isKey(c)) && seen.add(isKey(c))).filter((c) => !cooldowns.isCooling(c.provider.id));
      if (!attemptable.length) throw new AsomException('ALL_PROVIDERS_COOLING', 'all candidate providers are cooling down; retry later');
      return attemptable;
    },
  };
}

/* ---- the record: one struct makes both the echo headers and the ledger row ---- */
export function echoHeaders(r) {
  const h = {};
  if (r.egress === 'local' && r.servedModel != null) h['X-Asom-Served-By'] = `local:${r.servedModel}`;
  else if (r.servedProvider != null && r.servedModel != null) h['X-Asom-Served-By'] = `${r.servedProvider}/${r.servedModel}`;
  h['X-Asom-Egress'] = r.egress;
  if (r.costEst != null && r.costBasis !== 'none') { h['X-Asom-Cost-Est'] = String(r.costEst); h['X-Asom-Cost-Basis'] = r.costBasis; }
  return h;
}
export const usageCost = (p, u) => p ? u.promptTokens * p.inPerMTok / 1e6 + u.completionTokens * p.outPerMTok / 1e6 : null;
export const estimateTokens = (body) => Math.max(1, Math.trunc((body.messages || []).reduce((n, m) => n + (m.content || '').length, 0) / 4));
const bytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
const withIncludeUsage = ({ stream_options: so, ...b }) => ({ ...b, stream_options: { ...so, include_usage: true } });
const withConcreteModel = (body, id) => { if (body.model === id) return body; const { model, ...b } = body; return { ...b, model: id }; };

/* POST /v1/chat/completions with stream:true. A generator, so that the picture can walk beside it:
   it yields {at}, and is handed back what the outside world did. ms are the sample upstream's. */
export function* handleChat(d, { token, body, noTrain = false, fallback = [], policyHeader = null }) {
  let caller = 'unknown', requestedModel = '', egressed = false, el = 0;
  const { router, latency, cooldowns, hasKey, clock } = d;
  const rec = (o) => ({ ts: clock(), callerPkg: caller, requestedModel, servedProvider: null, servedModel: null, bytesOut: 0, tokensIn: null, tokensOut: null, costEst: null, costBasis: 'none', latencyMs: Math.round(el), ...o });
  try {
    const a = d.validate(token);
    if (a.revoked) throw new AsomException('TOKEN_REVOKED', 'this pairing was revoked');
    if (!a.pkg) throw new AsomException('NOT_PAIRED', 'unknown token; pair with asom first');
    caller = a.pkg; requestedModel = body.model;
    const upstream = withIncludeUsage(body), bytesOut = bytes(upstream), heuristicIn = estimateTokens(upstream);
    const plan = router.plan({ model: requestedModel, noTrain, fallback, policyHeader });
    el += 3; yield { at: 'plan', plan };

    if (plan[0].isLocal) {
      const m = plan[0].modelId, mk = (usage, chars, status) => rec({ servedProvider: 'local', servedModel: m, egress: 'local', tokensIn: usage?.promptTokens ?? heuristicIn, tokensOut: usage?.completionTokens ?? (chars ? Math.max(1, Math.trunc(chars / 4)) : null), status });
      const first = yield { at: 'local', modelId: m, heuristicIn }; el += first.ms;
      const view = mk(null, 0, 200); yield { at: 'commit', status: 200, headers: echoHeaders(view) };
      const s = yield { at: 'stream', candidate: plan[0], first }; el += s.ms;
      const row = mk(s.usage, s.outChars, 200); yield { at: 'row', record: row };
      return { status: 200, record: row };
    }

    for (const c of plan) {
      if (!hasKey(c.provider.id)) continue;
      const attemptBytes = bytes(withConcreteModel(upstream, c.modelId));
      const out = yield { at: 'attempt', candidate: c, heuristicIn }; el += out.ms;
      if (out.error) {
        if (out.retryable) {
          cooldowns.recordFailure(c.provider.id); egressed = true;
          yield { at: 'row', record: { ...rec({ servedProvider: c.provider.id, servedModel: c.modelId, egress: 'cloud', bytesOut: attemptBytes, status: out.error }), latencyMs: Math.round(out.ms) } };
          continue;
        }
        const r = rec({ servedProvider: c.provider.id, servedModel: c.modelId, egress: 'cloud', bytesOut, status: out.error });
        yield { at: 'row', record: r }; yield { at: 'commit', status: out.error, headers: echoHeaders(r) }; return { status: out.error, record: r };
      }
      cooldowns.recordSuccess(c.provider.id); latency.record(c.provider.id, out.ms); egressed = true;
      const view = rec({ servedProvider: c.provider.id, servedModel: c.modelId, egress: 'cloud', bytesOut, status: 200 });
      yield { at: 'commit', status: 200, headers: echoHeaders(view) };
      const s = yield { at: 'stream', candidate: c, first: out }; el += s.ms;
      const p = c.provider.pricing[c.modelId], u = s.usage, hOut = Math.max(s.outChars > 0 ? 1 : 0, Math.trunc(s.outChars / 4));
      const tokensIn = u?.promptTokens ?? heuristicIn, tokensOut = u?.completionTokens ?? (hOut > 0 ? hOut : null);
      const [costEst, costBasis] = u && p ? [usageCost(p, u), 'usage'] : p ? [usageCost(p, { promptTokens: tokensIn, completionTokens: tokensOut ?? 0 }), 'heuristic'] : [null, 'none'];
      const row = rec({ servedProvider: c.provider.id, servedModel: c.modelId, egress: 'cloud', bytesOut, tokensIn, tokensOut, costEst, costBasis, status: s.cut ? 502 : 200 });
      yield { at: 'row', record: row };
      return { status: 200, cut: !!s.cut, record: row };
    }
    throw new AsomException('ALL_PROVIDERS_COOLING', 'all candidate providers failed and are cooling down; retry later');
  } catch (e) {
    if (!(e instanceof AsomException)) throw e;
    if (!el) el = 2;
    const r = rec({ egress: egressed ? 'cloud' : 'local', status: e.httpStatus });
    yield { at: 'row', record: r };
    yield { at: 'commit', status: e.httpStatus, headers: echoHeaders(r), error: { code: e.code, message: e.message } };
    return { status: e.httpStatus, error: e, record: r };
  }
}
