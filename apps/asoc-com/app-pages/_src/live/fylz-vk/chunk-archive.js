// Loaded only when a 7z, RAR, ISO, CAB or similar archive is opened. libarchive.js, MIT (libarchive itself is BSD).
// Its worker and its WebAssembly travel inside this script and start from a blob, so nothing is fetched and a sandboxed page can run it too.
import { Archive } from 'libarchive.js';
import worker from 'fylz:worker';
import wasm from 'fylz:wasm';
let url = '';
window.FylzArchive = {
  async open(bytes, name) {
    if (!url) url = URL.createObjectURL(new Blob([`const W=Uint8Array.from(atob("${wasm}"),c=>c.charCodeAt(0));self.fetch=()=>Promise.resolve(new Response(W,{headers:{"content-type":"application/wasm"}}));\n`, worker], { type: 'text/javascript' }));
    Archive.init({ getWorker: () => new Worker(url, { type: 'module' }) });
    let dead; const wait = new Promise((_, no) => { dead = setTimeout(() => no(Error('The unpacker did not start in this browser.')), 9000); });
    try {
      const a = await Promise.race([Archive.open(new File([bytes], name)), wait]);
      const list = (await a.getFilesArray()).map((e) => ({ path: `${e.path}${e.file.name}`, size: e.file.size, dir: false, file: e.file }));
      const locked = await a.hasEncryptedData().catch(() => null);
      return { list, locked, extract: async (e) => new Uint8Array(await (await e.file.extract()).arrayBuffer()), close: () => a.close && a.close() };
    } finally { clearTimeout(dead); }
  }
};
