// Subrequest metering for hosts with a hard per-invocation cap (Cloudflare Workers Free: 50).
// Wraps a ledger and counts what each call costs the GitHub/Gitea backend (get/put/del/list = 1 request each;
// update, updateText and remove read first, so 2). Retries inside the ledger are not counted: keep headroom.
const COST = { read: 1, readJson: 1, create: 1, update: 2, updateText: 2, remove: 2, list: 1 }

export function meterLedger(ledger) {
  const m = { used: 0 }
  const out = { meter: m }
  for (const [name, cost] of Object.entries(COST)) out[name] = (...a) => { m.used += cost; return ledger[name](...a) }
  return out
}
