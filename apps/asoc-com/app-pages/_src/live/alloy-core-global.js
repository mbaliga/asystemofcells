// The two heat packages are plain scripts that register themselves with a `forge` object. This is the part of it they use.
export const runs = {}, now = { ext: {} };
globalThis.forge = { analysis: { register: (id, o) => { runs[id] = o.run; } }, agent: { tool() {} }, storage: { project: { get: async (k) => ((now.ext || {})['xyz.mdhv.thermal-estimate'] || {})[k], set: async () => {} } } };
