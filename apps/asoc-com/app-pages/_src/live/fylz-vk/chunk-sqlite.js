// Loaded only when a SQLite database is opened. sql.js, MIT. This build carries its WebAssembly inside the script, so nothing is fetched.
import init from 'sql.js/dist/sql-wasm-inline.js';
window.FylzSqlite = init;
