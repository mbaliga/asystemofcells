// Cloudflare entry for asystemofcells.com. Static files are served by Workers static assets and never reach this code;
// wrangler.jsonc sends only /api/* here. All logic is in core.js (testable under node).
import { WorkerEntrypoint } from 'cloudflare:workers'
import { handleRequest, scheduledRebuild } from './core.js'

/** The loopback target: owner slices call this so each runs as its own invocation (see core.js). */
export class Slice extends WorkerEntrypoint {
  fetch(request) { return handleRequest(request, this.env, null) }
}

export default {
  fetch(request, env, ctx) {
    // wrangler.jsonc sends only /api/* here first, but a path with no static file also lands here: give it back to the
    // assets binding so html_handling and the 404 page apply as they would without a Worker.
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    return handleRequest(request, env, (r) => ctx.exports.Slice.fetch(r))
  },
  scheduled(controller, env, ctx) { ctx.waitUntil(scheduledRebuild(env, (r) => ctx.exports.Slice.fetch(r))) },
}
