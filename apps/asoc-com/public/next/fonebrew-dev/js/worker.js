import { look } from './read.js';
onmessage = (e) => { try { postMessage({ ok: look(e.data) }); } catch (x) { postMessage({ no: x.message }); } };
